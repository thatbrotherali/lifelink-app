import { Paperclip, SendHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useT, vault } from '@/core';
import { Checkbox, IconButton } from '@/ui';
import { useErrorText } from '../common';
import { MessagingError } from '../lib/errors';
import { preparePhoto } from '../lib/image';
import type { Messaging } from '../live/messaging';
import type { MessageItem } from '../live/model';
import type { OutgoingFile } from '../live/outbox';
import { messageText } from './preview';

/** What was being written, per conversation, for as long as the app is open. */
const drafts = new Map<string, string>();
vault.subscribe(() => { if (vault.getStatus() !== 'unlocked') drafts.clear(); });

export function Composer({ messaging, roomId, plainAllowed, replyTo, onReplied }: {
  messaging: Messaging; roomId: string; plainAllowed: boolean; replyTo?: MessageItem; onReplied: () => void;
}) {
  const t = useT();
  const errorText = useErrorText();
  const [text, setText] = useState(() => drafts.get(roomId) ?? '');
  const [file, setFile] = useState<File>();
  const [original, setOriginal] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const photo = file !== undefined && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);

  useEffect(() => { if (replyTo) field.current?.focus(); }, [replyTo]);
  useEffect(() => {
    // Grows with what is written, up to the limit in the style sheet.
    const el = field.current!;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 3}px`;
  }, [text]);

  const write = (value: string) => {
    setText(value);
    drafts.set(roomId, value);
  };
  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const words = text.trim();
    if (busy || (!words && !file)) return;
    setBusy(true);
    setError(undefined);
    // Emptied at once: the member may already be typing the next message while this one is saved.
    write('');
    try {
      let ready: OutgoingFile | undefined;
      if (file) {
        const limit = await messaging.fileLimit();
        const prepared = original ? undefined : await preparePhoto(file);
        const blob = prepared?.blob ?? file;
        if (blob.size === 0) throw new MessagingError('file-empty');
        if (blob.size > limit) throw new MessagingError('too-big');
        const type = blob.type || 'application/octet-stream';
        const name = prepared && type === 'image/jpeg' ? file.name.replace(/\.\w+$/, '') + '.jpg' : file.name;
        ready = { blob: new Blob([blob], { type }), name, type, ...(prepared ? { width: prepared.width, height: prepared.height } : {}) };
      }
      await messaging.outbox.add({
        roomId, ...(words ? { text: words } : {}), ...(ready ? { file: ready } : {}), ...(replyTo ? { replyTo: replyTo.id } : {}), ...(plainAllowed ? { plainAllowed } : {}),
      });
      setFile(undefined);
      setOriginal(false);
      onReplied();
    } catch (e) {
      setError(errorText(e));
      write([words, drafts.get(roomId)].filter(Boolean).join('\n')); // Nothing that was written is lost.
    }
    setBusy(false);
    field.current?.focus();
  };

  return (
    <form className="messages-composer" onSubmit={(e) => void send(e)}>
      {replyTo && (
        <div className="messages-composer__extra">
          <p className="messages-quote"><strong>{t('messages.chat.replying', { name: replyTo.from.name })}</strong> {messageText(t, replyTo).slice(0, 120)}</p>
          <IconButton icon={X} label={t('messages.chat.notReply')} onClick={onReplied} />
        </div>
      )}
      {file && (
        <div className="messages-composer__extra">
          <div>
            <strong className="messages-composer__name">{file.name}</strong>
            {photo && (
              <>
                <Checkbox label={t('messages.chat.original')} checked={original} onChange={setOriginal} />
                <p className="ll-muted ll-small">{t('messages.chat.originalHint')}</p>
              </>
            )}
          </div>
          <IconButton icon={X} label={t('messages.chat.removeFile')} onClick={() => setFile(undefined)} />
        </div>
      )}
      {error && <p className="ll-field__error" role="alert">{error}</p>}
      <div className="messages-composer__row">
        <input
          ref={picker} type="file" hidden data-testid="file-picker"
          onChange={(e) => { setFile(e.target.files?.[0]); e.target.value = ''; }}
        />
        <IconButton icon={Paperclip} label={t('messages.chat.attach')} onClick={() => picker.current?.click()} />
        <textarea
          ref={field} rows={1} className="ll-input" dir="auto"
          aria-label={t(file ? 'messages.chat.caption' : 'messages.chat.write')} placeholder={t(file ? 'messages.chat.caption' : 'messages.chat.write')}
          value={text} onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            // With a real keyboard Enter sends. On a touch screen it makes a new line, as people expect there.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <IconButton icon={SendHorizontal} label={t('messages.chat.send')} variant="primary" type="submit" disabled={busy || (!text.trim() && !file)} />
      </div>
    </form>
  );
}
