import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { claimSound, formatDate, noteActivity, soundInterruption, useT } from '@/core';
import { Banner, Button, TextField } from '@/ui';
import { clock } from '../format';
import { useAutosave } from './useAutosave';
import { WorkActions } from './WorkActions';
import { fileOf, saveWork, type Work } from './works';

const LONGEST = 10 * 60;
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];
type Problem = 'denied' | 'none' | 'unsupported' | 'unsaved' | 'call' | 'sos';

export function SoundWork({ id, work, sound: saved }: { id: string; work?: Work; sound?: Blob }) {
  const t = useT();
  const [title, setTitle] = useState(work?.title ?? '');
  const [sound, setSound] = useState(saved);
  const [seconds, setSeconds] = useState(work?.seconds ?? 0);
  const [stage, setStage] = useState<'ready' | 'asking' | 'recording'>('ready');
  const [problem, setProblem] = useState<Problem>();
  const finish = useRef<() => void>(undefined);
  const live = useRef(true);
  const { state, changed, drop } = useAutosave(() => saveWork(id, { kind: 'sound', title: title.trim(), seconds }));
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      finish.current?.(); // Leaving the page ends the recording and keeps it.
    };
  }, []);

  const record = async () => {
    setProblem(undefined);
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices) return setProblem('unsupported');
    const stop = () => finish.current?.();
    const release = claimSound(stop);
    if (!release) return setProblem(soundInterruption());
    setStage('asking');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      release();
      setStage('ready');
      return setProblem((error as Error).name === 'NotFoundError' ? 'none' : 'denied');
    }
    const letGo = () => {
      stream.getTracks().forEach((x) => x.stop());
      release();
    };
    // The question can stay open for long: a call may have begun, or the member may have left.
    if (!live.current || soundInterruption()) {
      letGo();
      return setStage('ready');
    }
    const recorder = new MediaRecorder(stream, { mimeType: TYPES.find((x) => MediaRecorder.isTypeSupported(x)), audioBitsPerSecond: 64_000 });
    const parts: Blob[] = [];
    const began = Date.now();
    const soFar = () => Math.min(LONGEST, Math.round((Date.now() - began) / 1000));
    const timer = setInterval(() => {
      noteActivity(); // Speaking is being present: the private space must not lock now.
      setSeconds(soFar());
      if (soFar() >= LONGEST) stop();
    }, 500);
    let length = 0;
    recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    recorder.onstop = () => {
      clearInterval(timer);
      letGo();
      const blob = new Blob(parts, { type: recorder.mimeType.split(';')[0] });
      const name = title.trim() || t('create.sound.name', { date: formatDate(new Date(), { dateStyle: 'medium', timeStyle: 'short' }) });
      if (live.current) {
        setStage('ready');
        setSeconds(length);
        setTitle(name);
        setSound(blob);
      }
      saveWork(id, { kind: 'sound', title: name, seconds: length }, { sound: blob }).catch(() => live.current && setProblem('unsaved'));
    };
    // Also when the microphone is unplugged or taken by another app.
    stream.getAudioTracks()[0]?.addEventListener('ended', stop);
    finish.current = () => {
      finish.current = undefined;
      length = Math.max(1, soFar());
      if (recorder.state !== 'inactive') recorder.stop();
    };
    recorder.start(1000);
    setSeconds(0);
    setStage('recording');
  };

  return (
    <div className="ll-stack create-write">
      {problem && <Banner tone="warn" live>{t(problem === 'call' || problem === 'sos' ? `create.player.problem.${problem}` : `create.sound.problem.${problem}`)}</Banner>}
      {!sound && (
        <div className="create-record" data-on={stage === 'recording' || undefined}>
          <span className="create-record__time" role="timer" aria-label={t('create.sound.length')}>{clock(seconds)}</span>
          {stage === 'recording'
            ? <Button variant="primary" icon={Square} onClick={() => finish.current?.()}>{t('create.sound.stop')}</Button>
            : <Button variant="primary" icon={Mic} disabled={stage === 'asking'} onClick={() => void record()}>{t('create.sound.start')}</Button>}
          <p className="ll-muted ll-small" role="status">{t(stage === 'recording' ? 'create.sound.on' : stage === 'asking' ? 'create.sound.asking' : 'create.sound.note', { count: LONGEST / 60 })}</p>
        </div>
      )}
      {sound && <Listen sound={sound} label={title || t('create.make.untitled.sound')} />}
      {sound && <p className="ll-muted">{t('create.sound.length')}: {clock(seconds)}</p>}
      {sound && <TextField label={t('create.make.titleField')} optional value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); changed(); }} />}
      {sound && <WorkActions id={id} state={state} empty={false} onDrop={drop} file={async () => fileOf(title, t('create.make.untitled.sound'), sound)} />}
    </div>
  );
}

function Listen({ sound, label }: { sound: Blob; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [stop] = useState(() => () => audio.current?.pause());
  const release = useRef<() => void>(undefined);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(sound);
    setUrl(next);
    return () => {
      release.current?.();
      URL.revokeObjectURL(next);
    };
  }, [sound]);
  return (
    <audio
      ref={audio} src={url} controls aria-label={label}
      onPlay={() => {
        const free = claimSound(stop);
        if (free) release.current = free;
        else stop();
      }}
      onPause={() => release.current?.()}
    />
  );
}
