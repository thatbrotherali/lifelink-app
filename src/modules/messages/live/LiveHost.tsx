/**
 * Calls and emoji comparisons can start while any page is open, so they are drawn in a place of their
 * own next to the app. Exists only while messaging runs.
 */
import { Camera, CameraOff, Maximize2, Mic, MicOff, Minimize2, Phone, PhoneOff, SwitchCamera, Video } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useT } from '@/core';
import { Banner, Button, Dialog, IconButton, RingsMark, type IconType } from '@/ui';
import { useValue } from '../lib/observable';
import '../messages.css';
import type { Calls, CallView } from './calls';
import type { Keys } from './keys';
import type { Messaging } from './messaging';

export function mountLiveHost(messaging: Messaging): () => void {
  const place = document.createElement('div');
  document.body.append(place);
  const root = createRoot(place);
  root.render(<LiveHost messaging={messaging} />);
  return () => {
    // Not during React's own work, which may be what is closing us.
    setTimeout(() => {
      root.unmount();
      place.remove();
    });
  };
}

function LiveHost({ messaging: { calls, keys } }: { messaging: Messaging }) {
  const call = useValue(calls.view);
  return (
    <>
      {call && <Call key={call.id} call={call} calls={calls} />}
      {!call && <Compare keys={keys} />}
    </>
  );
}

function useSeconds(since: number | undefined): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!since) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [since]);
  return since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Plays a stream. The other person's voice always goes through one <audio>, whatever is on screen. */
function Media({ stream, kind, muted, label, className }: { stream?: MediaStream; kind: 'video' | 'audio'; muted?: boolean; label?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== (stream ?? null)) el.srcObject = stream ?? null;
    if (stream) void el.play().catch(() => undefined);
  });
  return kind === 'audio'
    ? <audio ref={ref} autoPlay data-call-audio />
    : <video ref={ref} autoPlay playsInline muted={muted} aria-label={label} className={className} />;
}

function Call({ call, calls }: { call: CallView; calls: Calls }) {
  const t = useT();
  const [small, setSmall] = useState(false);
  const seconds = useSeconds(call.stage === 'connected' ? call.since : undefined);
  const status =
    call.stage === 'ended' ? t(`messages.call.end.${call.end ?? 'over'}`)
    : call.stage === 'connected' ? clock(seconds)
    : call.stage === 'connecting' ? t('messages.call.connecting')
    : call.incoming ? t(call.video ? 'messages.call.incomingVideo' : 'messages.call.incomingVoice')
    : t('messages.call.ringing');
  const show = small && call.stage !== 'ended';
  return (
    <>
      <Media kind="audio" stream={call.remote} />
      {show ? (
        <section className="messages-callbar" aria-label={t('messages.call.with', { name: call.name })}>
          <span><strong>{call.name}</strong> <span>{status}</span></span>
          <IconButton icon={Maximize2} label={t('messages.call.bigger')} onClick={() => setSmall(false)} />
          <IconButton icon={PhoneOff} label={t('messages.call.hangUp')} className="messages-end" onClick={() => calls.hangUp()} />
        </section>
      ) : (
        <CallScreen call={call} calls={calls} status={status} onSmaller={() => setSmall(true)} />
      )}
    </>
  );
}

function CallScreen({ call, calls, status, onSmaller }: { call: CallView; calls: Calls; status: string; onSmaller: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  const { stage } = call;
  const asking = stage === 'ringing' && call.incoming;
  const picture = stage === 'connected' && call.remoteVideo;
  return (
    <dialog
      ref={ref}
      className="messages-call"
      aria-labelledby="messages-call-name"
      data-stage={stage}
      onCancel={(e) => {
        e.preventDefault(); // Escape must not end a call by accident.
        if (stage === 'ended') calls.dismiss();
        else if (!asking) onSmaller();
      }}
    >
      {picture && <Media kind="video" stream={call.remote} muted label={t('messages.call.theirPicture', { name: call.name })} className="messages-call__remote" />}
      <div className="messages-call__head">
        {!picture && <RingsMark size={120} strokeWidth={4.5} left="var(--plate-steel)" right="var(--plate-ice)" />}
        <h2 id="messages-call-name">{call.name}</h2>
        <p role="status" aria-live={stage === 'connected' ? 'off' : 'polite'}>{status}</p>
        {stage !== 'ended' && !asking && (
          <IconButton icon={Minimize2} label={t('messages.call.smaller')} className="messages-call__min" onClick={onSmaller} />
        )}
      </div>
      {!call.cameraOff && call.local && (
        <Media kind="video" stream={call.local} muted label={t('messages.call.yourPicture')} className="messages-call__local" />
      )}
      <div className="messages-call__foot">
        {stage === 'ended' && (
          <>
            {(call.end === 'no-media' || call.end === 'no-route') && (
              <Banner tone="warn">{t(call.end === 'no-media' ? 'messages.call.mediaHelp' : call.noRelay ? 'messages.call.noRelay' : 'messages.call.routeHelp')}</Banner>
            )}
            <Button onClick={() => calls.dismiss()}>{t('common.close')}</Button>
          </>
        )}
        {asking && (
          <div className="messages-call__buttons">
            <Control icon={PhoneOff} label={t('messages.call.decline')} tone="end" onClick={() => calls.decline()} />
            {call.video && <Control icon={Phone} label={t('messages.call.answerVoice')} onClick={() => void calls.answer(false)} />}
            <Control icon={call.video ? Video : Phone} label={t('messages.call.answer')} tone="go" onClick={() => void calls.answer(call.video)} />
          </div>
        )}
        {stage !== 'ended' && !asking && (
          <div className="messages-call__buttons">
            {stage === 'connected' && (
              <>
                <Control icon={call.muted ? MicOff : Mic} label={t(call.muted ? 'messages.call.unmute' : 'messages.call.mute')} on={call.muted} onClick={() => void calls.toggleMute()} />
                <Control icon={call.cameraOff ? CameraOff : Camera} label={t(call.cameraOff ? 'messages.call.cameraOn' : 'messages.call.cameraOff')} on={call.cameraOff} onClick={() => void calls.toggleCamera()} />
                {!call.cameraOff && call.cameras > 1 && <Control icon={SwitchCamera} label={t('messages.call.switch')} onClick={() => void calls.switchCamera()} />}
              </>
            )}
            <Control icon={PhoneOff} label={t('messages.call.hangUp')} tone="end" onClick={() => calls.hangUp()} />
          </div>
        )}
      </div>
    </dialog>
  );
}

function Control({ icon: Icon, label, tone, on, onClick }: { icon: IconType; label: string; tone?: 'end' | 'go'; on?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="messages-control" data-tone={tone} data-on={on || undefined} onClick={onClick}>
      <span><Icon size={26} aria-hidden /></span>
      {label}
    </button>
  );
}

function Compare({ keys }: { keys: Keys }) {
  const t = useT();
  const c = useValue(keys.comparison);
  if (!c) return null;
  const params = { name: c.name };
  const close = () => keys.closeComparison();
  const title = c.ownDevice ? t('messages.compare.ownTitle') : t('messages.compare.title', params);
  return (
    <Dialog
      title={title}
      onClose={close}
      actions={
        c.step === 'asked' ? (
          <>
            <Button onClick={close}>{t('messages.compare.notNow')}</Button>
            <Button variant="primary" onClick={() => void keys.acceptComparison()}>{t('messages.compare.begin')}</Button>
          </>
        ) : c.step === 'compare' ? (
          <>
            <Button variant="danger" onClick={() => keys.differ()}>{t('messages.compare.differ')}</Button>
            <Button variant="primary" onClick={() => void keys.match()}>{t('messages.compare.same')}</Button>
          </>
        ) : ['done', 'different', 'stopped'].includes(c.step) ? (
          <Button variant="primary" onClick={close}>{t('common.done')}</Button>
        ) : (
          <Button onClick={close}>{t('common.cancel')}</Button>
        )
      }
    >
      <p role="status">{t(`messages.compare.${c.step}`, params)}</p>
      {c.step === 'compare' && c.emoji && (
        <ol className="messages-emoji">
          {c.emoji.map(({ symbol, word }, i) => <li key={i}><span aria-hidden>{symbol}</span>{word}</li>)}
        </ol>
      )}
    </Dialog>
  );
}
