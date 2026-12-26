import { useState } from 'react';
import { useT } from '@/core';
import { TextArea, TextField } from '@/ui';
import { useAutosave } from './useAutosave';
import { WorkActions } from './WorkActions';
import { fileOf, saveWork, type Work } from './works';

export function TextWork({ id, work }: { id: string; work?: Work }) {
  const t = useT();
  const [title, setTitle] = useState(work?.title ?? '');
  const [text, setText] = useState(work?.text ?? '');
  const { state, changed, drop } = useAutosave(() => saveWork(id, { kind: 'text', title: title.trim(), text }));
  const empty = !title.trim() && !text.trim();
  return (
    <div className="ll-stack create-write">
      <TextField label={t('create.make.titleField')} optional value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); changed(); }} />
      <TextArea label={t('create.write.text')} value={text} maxLength={200_000} onChange={(e) => { setText(e.target.value); changed(); }} />
      <WorkActions
        id={id} state={state} empty={empty} onDrop={drop}
        file={async () => fileOf(title, t('create.make.untitled.text'), new Blob([title.trim() ? `${title.trim()}\n\n${text}` : text], { type: 'text/plain' }))}
      />
    </div>
  );
}
