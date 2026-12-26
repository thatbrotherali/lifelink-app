import { Copy, MessageSquareText, Phone, RefreshCw, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAccount, useChannelState, useT, useVaultStatus } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, Card, Switch, Tag, UnlockForm } from '@/ui';
import { addStep, changeAlert, isDue, keyOf, lastDelivery, sendTo, useSending } from '../alert';
import { buildMessage, callLink, clock, metres, phonesOf, textLink } from '../message';
import { usePosition } from '../position';
import type { AlertRecord, Contact, Details, Purpose } from '../types';

/** A first position usually arrives within this time. After that the message goes without one. */
const PATIENCE = 5_000;

function useNow(every: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}

/** Everything a member can do with a message that is ready: the alert itself, or "I am safe now". */
export function AlertView({ alert, details, purpose }: { alert: AlertRecord; details: Details; purpose: Purpose }) {
  const t = useT();
  const key = keyOf(alert);
  const sos = purpose === 'sos';
  const now = useNow(10_000);
  const account = useAccount();
  const measured = usePosition({ on: sos && !alert.endedAt, ask: true });
  const position = measured.position ?? alert.position;
  const [geoLink, setGeoLink] = useState(details.geoLink);
  const [notice, setNotice] = useState<string>();
  const memberId = account.status === 'signed-in' ? account.address : undefined;
  const text = buildMessage({ details, alert, purpose, position, geoLink, memberId, now });

  const phones = phonesOf(details.contacts);
  const withPhone = details.contacts.filter((c) => c.phone);
  const step = (what: 'text' | 'call' | 'copied' | 'shared', to: Contact[] = []) => {
    if (position && sos) changeAlert(key, (a) => ({ ...a, position }));
    addStep(key, { what, purpose, to: to.map((c) => c.name), position: sos && !!position, ...(to.length === 1 ? { contactId: to[0]!.id } : {}) });
  };
  const texted = alert.steps.findLast((s) => s.what === 'text' && s.purpose === purpose);

  return (
    <>
      {phones.length > 0 && (
        <section className="safety-send" aria-label={t('safety.text.title')}>
          <a className="safety-ask" data-test={alert.test || undefined} href={textLink(phones, text)} onClick={() => step('text', withPhone)}>
            <strong><MessageSquareText size={28} aria-hidden />{phones.length > 1 ? t('safety.text.all', { count: phones.length }) : t('safety.text.one', { name: withPhone[0]!.name })}</strong>
            <span>{t(texted ? (sos ? 'safety.text.again' : 'safety.text.againSafe') : 'safety.text.then')}</span>
          </a>
          <p role="status" className="safety-known">{texted && t('safety.text.opened', { time: clock(texted.at) })}</p>
        </section>
      )}
      {sos && <PositionLine position={position} problem={measured.problem} now={now} />}
      <ConfirmedLine alert={alert} purpose={purpose} />
      <InMessages {...{ alert, details, purpose, text }} position={sos && !!position} settled={!!position || !!measured.problem} />

      <Card title={t('safety.each.title')}>
        {phones.length > 1 && <p className="ll-muted">{t('safety.each.why')}</p>}
        <ul className="safety-people">
          {details.contacts.map((c) => (
            <li key={c.id}>
              <span className="safety-people__name"><strong>{c.name}</strong><span className="ll-muted">{c.phone ?? t('safety.each.noPhone')}</span></span>
              {c.phone && (
                <span className="safety-people__do">
                  <a className="ll-button ll-button--secondary" href={textLink([c.phone], text)} onClick={() => step('text', [c])}>
                    <MessageSquareText size={20} aria-hidden />{t('safety.each.text')}<span className="ll-visually-hidden"> {c.name}</span>
                  </a>
                  <a className="ll-button ll-button--secondary" href={callLink(c.phone)} onClick={() => step('call', [c])}>
                    <Phone size={20} aria-hidden />{t('safety.each.call')}<span className="ll-visually-hidden"> {c.name}</span>
                  </a>
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t('safety.preview.title')}>
        <div className="ll-stack">
          <p className="safety-message">{text}</p>
          {sos && position && <Switch label={t('safety.preview.link')} hint={t('safety.preview.linkHint')} checked={geoLink} onChange={setGeoLink} />}
          <div className="ll-row">
            <Button icon={Copy} onClick={() => void platform.share.copy(text).then((ok) => { if (ok) step('copied'); setNotice(ok ? 'safety.preview.copied' : 'safety.preview.copyFailed'); })}>{t('safety.preview.copy')}</Button>
            <Button icon={Share2} onClick={() => void platform.share.share({ text }).then((r) => { if (r === 'shared' || r === 'copied') step(r); setNotice(`safety.preview.${r}`); })}>{t('safety.preview.share')}</Button>
          </div>
          <p role="status" className="ll-muted">{notice && t(notice)}</p>
        </div>
      </Card>
    </>
  );
}

function PositionLine({ position, problem, now }: { position?: AlertRecord['position']; problem?: string; now: Date }) {
  const t = useT();
  const minutes = position ? Math.floor((now.getTime() - Date.parse(position.at)) / 60_000) : 0;
  return (
    <div role="status" className="safety-position" data-found={!!position || undefined}>
      {position ? (
        <>
          <p><strong>{t('safety.position.found', { lat: position.latitude.toFixed(5), long: position.longitude.toFixed(5) })}</strong></p>
          <p>
            {t('safety.position.accuracy', { accuracy: metres(position.accuracy), time: clock(position.at) })}
            {minutes >= 2 && ` ${t('safety.position.old', { count: minutes })}`}
          </p>
        </>
      ) : (
        <>
          <p><strong>{t(problem ? 'safety.position.none' : 'safety.position.looking')}</strong></p>
          <p>{t(problem ? `safety.position.${problem}` : 'safety.position.wait')}</p>
        </>
      )}
    </div>
  );
}

function InMessages({ alert, details, purpose, text, position, settled }: {
  alert: AlertRecord; details: Details; purpose: Purpose; text: string; position: boolean;
  /** A position is known, or it is clear that there will not be one soon. */
  settled: boolean;
}) {
  const t = useT();
  const channel = useChannelState();
  const vaultStatus = useVaultStatus();
  const [unlocking, setUnlocking] = useState(false);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  const key = keyOf(alert);
  const reached = (c: Contact) => alert.steps.some((s) => s.contactId === c.id && s.purpose === 'sos' && (s.what === 'sent' || s.what === 'waiting'));
  // "I am safe" goes only to those who were told that something was wrong.
  const people = details.contacts.filter((c) => c.address && (purpose === 'sos' || reached(c)));
  const go = channel.ready && (purpose === 'safe' || settled || waited);
  useEffect(() => {
    if (!go) return;
    for (const c of people) if (isDue(alert, c, purpose, position)) void sendTo(key, c, purpose, text, position);
  });
  if (people.length === 0) return null;
  return (
    <Card title={t('safety.in.title')} action={channel.ready ? <Tag tone="ok">{t('safety.in.ready')}</Tag> : undefined}>
      <div className="ll-stack">
        {!channel.ready && <p>{t(`safety.in.${channel.reason}`)}</p>}
        {!channel.ready && channel.reason === 'locked' && vaultStatus === 'locked' && (
          unlocking ? <UnlockForm onDone={() => setUnlocking(false)} /> : <div><Button onClick={() => setUnlocking(true)}>{t('safety.in.unlock')}</Button></div>
        )}
        <ul className="safety-people" aria-live="polite">
          {people.map((c) => (
            <Delivery key={c.id} {...{ alert, contact: c, purpose }} ready={channel.ready} onAgain={() => void sendTo(key, c, purpose, text, position)} />
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Delivery({ alert, contact, purpose, ready, onAgain }: { alert: AlertRecord; contact: Contact; purpose: Purpose; ready: boolean; onAgain: () => void }) {
  const t = useT();
  const sending = useSending(keyOf(alert), contact);
  const last = lastDelivery(alert, contact, purpose);
  return (
    <li>
      <span className="safety-people__name">
        <strong>{contact.name}</strong>
        <span>{sending ? t('safety.in.sending') : last ? t(`safety.in.${last.what}`, { time: clock(last.at) }) : t('safety.in.notYet')}</span>
      </span>
      {last && ready && !sending && (
        <Button icon={RefreshCw} onClick={onAgain}>{t(last.what === 'sent' && purpose === 'sos' ? 'safety.in.update' : 'safety.in.again')}</Button>
      )}
    </li>
  );
}

/** Says plainly, and without waiting to be asked, whether the people reading can rely on who sent this. */
function ConfirmedLine({ alert, purpose }: { alert: AlertRecord; purpose: Purpose }) {
  const t = useT();
  const c = purpose === 'safe' ? alert.safe : alert.confirmation;
  if (!c) return null;
  return <Banner tone={c.by === 'none' ? 'warn' : 'ok'}>{t(`safety.confirmed.${c.by}`, { time: clock(c.at) })}</Banner>;
}
/** Nobody should have to look twice to know that this is not real. */
export function TestBanner() {
  const t = useT();
  return <p className="safety-test"><strong>{t('safety.test.tag')}</strong> {t('safety.test.body')}</p>;
}
