import { FileUp, ImageUp, QrCode as QrIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useT } from '@/core';
import { Button, TextArea } from '@/ui';
import { readPicture } from '@/ui/qr/read';
import { Scanner } from '@/ui/qr/Scanner';
import { MAX_BYTES } from '../exchange';

/** Takes in a code by camera, picture, paste or file. It only hands over text: the caller checks it. */
export function CodeReader({ label, action, files, error, onText, onProblem }: {
  label: string;
  action: string;
  /** Also offer LifeLink files. */
  files?: boolean;
  error?: string;
  onText: (text: string) => void;
  onProblem: (problem: 'too-big' | 'no-code' | 'unreadable') => void;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [scanning, setScanning] = useState(false);
  const picture = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const take = (input: HTMLInputElement, use: (f: File) => Promise<void>) => {
    const f = input.files?.[0];
    input.value = '';
    if (f) void use(f).catch(() => onProblem('unreadable'));
  };
  return (
    <div className="ll-stack">
      <div className="ll-row">
        <Button icon={QrIcon} onClick={() => setScanning(true)}>{t('community.code.scan')}</Button>
        <Button icon={ImageUp} onClick={() => picture.current?.click()}>{t('community.code.picture')}</Button>
        {files && <Button icon={FileUp} onClick={() => file.current?.click()}>{t('community.code.file')}</Button>}
      </div>
      <input
        ref={picture} type="file" accept="image/*" hidden data-testid="code-picture"
        onChange={(e) => take(e.target, async (f) => {
          const code = await readPicture(f).catch(() => undefined);
          if (code) onText(code);
          else onProblem('no-code');
        })}
      />
      <input
        ref={file} type="file" hidden data-testid="code-file"
        onChange={(e) => take(e.target, async (f) => {
          if (f.size > MAX_BYTES) onProblem('too-big');
          else onText(await f.text());
        })}
      />
      <form className="ll-stack" noValidate onSubmit={(e) => { e.preventDefault(); if (text.trim()) onText(text); }}>
        <TextArea label={label} value={text} onChange={(e) => setText(e.target.value)} error={error} autoCapitalize="none" autoComplete="off" spellCheck={false} rows={3} />
        <div><Button type="submit" disabled={!text.trim()}>{action}</Button></div>
      </form>
      {scanning && (
        <Scanner
          title={t('community.code.scanTitle')} body={t('community.code.scanBody')} denied={t('community.code.denied')} picture={t('community.code.camera')}
          onClose={() => setScanning(false)} onCode={(code) => { setScanning(false); onText(code); }}
        />
      )}
    </div>
  );
}
