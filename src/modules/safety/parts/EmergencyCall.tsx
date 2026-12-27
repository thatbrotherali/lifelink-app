import { Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { emergencyNumber, useEmergencyGuessed, useEmergencyNumber, useT } from '@/core';
import { Button, TextField } from '@/ui';
import { callLink, cleanEmergency } from '../message';

/**
 * Always the first thing on every SOS page. Needs no set-up, passcode or connection.
 * `brief`: the button alone, while the member is in the middle of something. `test`: says that this one is real.
 */
export function EmergencyCall({ onCall, brief, test }: { onCall?: () => void; brief?: boolean; test?: boolean }) {
  const t = useT();
  const number = useEmergencyNumber();
  const guessed = useEmergencyGuessed();
  const [changing, setChanging] = useState(false);
  return (
    <section className="safety-emergency" aria-label={t('safety.emergency.title')}>
      {number ? (
        <>
          <a className="safety-emergency__call" href={callLink(number)} onClick={onCall}>
            <Phone size={30} aria-hidden /><span>{t(test ? 'safety.emergency.real' : 'safety.emergency.call', { number })}</span>
          </a>
          {!brief && <div className="safety-emergency__note">
            <p>{t(guessed ? 'safety.emergency.guessed' : 'safety.emergency.note')}</p>
            {!changing && <Button variant="quiet" onClick={() => setChanging(true)}>{t('safety.emergency.change')}</Button>}
          </div>}
        </>
      ) : (
        <>
          <p className="safety-emergency__lead">{t('safety.emergency.unset')}</p>
          <a className="safety-emergency__call" href="tel:112" onClick={onCall}>
            <Phone size={30} aria-hidden /><span>{t('safety.emergency.call', { number: '112' })}</span>
          </a>
        </>
      )}
      {(changing || !number) && !brief && <NumberForm key={number} now={number} onDone={() => setChanging(false)} />}
    </section>
  );
}

function NumberForm({ now = '', onDone }: { now?: string; onDone: () => void }) {
  const t = useT();
  const [value, setValue] = useState(now);
  const [error, setError] = useState<string>();
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const clean = cleanEmergency(value);
    if (!clean) return setError('safety.emergency.bad');
    try {
      await emergencyNumber.set(clean);
      onDone();
    } catch {
      setError('safety.saveFailed');
    }
  };
  return (
    <form className="ll-stack-s" onSubmit={(e) => void save(e)} noValidate>
      <TextField
        label={t('safety.emergency.label')} hint={t('safety.emergency.hint')} type="tel" autoComplete="off" value={value}
        onChange={(e) => setValue(e.target.value)} error={error && t(error)}
      />
      <div className="ll-row">
        <Button type="submit">{t('safety.emergency.save')}</Button>
        {now && <Button variant="quiet" onClick={onDone}>{t('common.cancel')}</Button>}
      </div>
    </form>
  );
}
