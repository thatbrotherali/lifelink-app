import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount, useQuiet, useT } from '@/core';
import { Switch } from '@/ui';
import { addStep, keyOf, startAlert } from '../alert';
import { recentConfirmation } from '../details';
import { buildMessage, phonesOf, textLink } from '../message';
import { positionNow } from '../position';
import { setQuiet } from '../quiet';
import type { Confirmation, Details } from '../types';
import { useConfirm } from './useConfirm';

/** Only phones open the messaging app without asking; elsewhere the link may lead nowhere. */
const onPhone = () => /Android|iPhone/.test(navigator.userAgent);

/** The one big button. Used for the real thing and, marked TEST, for practice. */
export function AskPanel({ details, test, onAsking }: { details: Details; test: boolean; onAsking?: (asking: boolean) => void }) {
  const t = useT();
  const navigate = useNavigate();
  const quiet = useQuiet();
  const account = useAccount();
  const [gone, setGone] = useState(false);

  const go = (confirmation: Confirmation, direct: boolean) => {
    if (gone) return; // Two quick taps are one alert.
    setGone(true);
    const position = positionNow();
    const alert = startAlert({ test, quiet, confirmation, position });
    const phones = phonesOf(details.contacts);
    if (direct && phones.length > 0 && onPhone()) {
      // Inside the tap itself, so the phone allows it. Saves the member one more button.
      const memberId = account.status === 'signed-in' ? account.address : undefined;
      window.location.href = textLink(phones, buildMessage({ details, alert, purpose: 'sos', position, geoLink: details.geoLink, memberId }));
      addStep(keyOf(alert), { what: 'text', purpose: 'sos', to: details.contacts.filter((c) => c.phone).map((c) => c.name), position: !!position });
    }
    void navigate(`/safety/alert/${encodeURIComponent(keyOf(alert))}`);
  };
  const { start, asking, panel } = useConfirm(details, (c) => go(c, c.by === 'none')); // "none" always comes straight from a tap.
  const press = () => {
    const recent = details.trusted ? recentConfirmation() : undefined;
    if (recent) go(recent, true);
    else start();
  };

  useEffect(() => onAsking?.(asking), [asking, onAsking]);
  if (asking) return panel;
  return (
    <div className="ll-stack">
      <button type="button" className="safety-ask" data-test={test || undefined} onClick={press}>
        <strong>{t(test ? 'safety.ask.test' : 'safety.ask')}</strong>
        <span>{t('safety.ask.detail', { count: details.contacts.length })}</span>
      </button>
      {details.allowUnconfirmed && (
        <button type="button" className="ll-button ll-button--full safety-outline" onClick={() => go({ by: 'none', at: new Date().toISOString() }, true)}>
          {t('safety.ask.unconfirmed')}
        </button>
      )}
      <Switch label={t('safety.quiet')} hint={t('safety.quiet.hint')} checked={quiet} onChange={(on) => void setQuiet(on)} />
    </div>
  );
}
