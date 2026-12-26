import { ImageUp, QrCode } from 'lucide-react';
import { useRef, useState } from 'react';
import { useT } from '@/core';
import { Button, TextField } from '@/ui';
import { readPicture } from '@/ui/qr/read';
import { Scanner } from '@/ui/qr/Scanner';
import { useErrorText } from '../common';
import { domainOf, parsePerson } from '../lib/address';
import type { Messaging } from '../live/messaging';

export interface Found {
  id: string;
  /** The name on the server. */
  name: string;
  /** The name on the scanned card, if it says something else. */
  cardName?: string;
}

/** Finds one person by member ID, by a pasted contact code, or by scanning a LifeLink card. */
export function PersonField({ messaging, action, primary, onFound }: { messaging: Messaging; action: string; primary?: boolean; onFound: (person: Found) => void | Promise<void> }) {
  const t = useT();
  const errorText = useErrorText();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const find = async (input: string) => {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const { id, name: cardName } = parsePerson(input, messaging.me);
      const name = await messaging.lookUp(id);
      await onFound({ id, name, ...(cardName && cardName !== name ? { cardName } : {}) });
      setText('');
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };
  const fromPicture = async (file: File | undefined) => {
    if (!file) return;
    const code = await readPicture(file).catch(() => undefined);
    if (!code) return setError(t('messages.new.noCode'));
    setText(code);
    await find(code);
  };
  return (
    <div className="ll-stack">
      <form className="ll-stack" onSubmit={(e) => { e.preventDefault(); void find(text); }} noValidate>
        <TextField
          label={t('messages.new.person')} hint={t('messages.new.personHint', { domain: domainOf(messaging.me) })}
          value={text} onChange={(e) => setText(e.target.value)} error={error} autoComplete="off" autoCapitalize="none" spellCheck={false}
        />
        <div><Button type="submit" variant={primary ? 'primary' : 'secondary'} disabled={busy || !text.trim()}>{action}</Button></div>
      </form>
      <div className="ll-row">
        <Button icon={QrCode} onClick={() => setScanning(true)}>{t('messages.new.scan')}</Button>
        <Button icon={ImageUp} onClick={() => picker.current?.click()}>{t('messages.new.picture')}</Button>
        <input
          ref={picker} type="file" accept="image/*" hidden data-testid="code-picture"
          onChange={(e) => { void fromPicture(e.target.files?.[0]); e.target.value = ''; }}
        />
      </div>
      {scanning && (
        <Scanner
          title={t('messages.new.scanTitle')} body={t('messages.new.scanBody')} denied={errorText('camera-denied')} picture={t('messages.call.yourPicture')}
          onClose={() => setScanning(false)}
          onCode={(code) => { setScanning(false); setText(code); void find(code); }}
        />
      )}
    </div>
  );
}
