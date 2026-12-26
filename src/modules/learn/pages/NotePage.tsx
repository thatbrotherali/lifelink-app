import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, PageHeader, TextArea, useToast, VaultGate } from '@/ui';
import { findItem } from '../adapters';
import { notes, saveNote } from '../notes';
import { useLoaded } from '../parts/hooks';
import { pathOf } from '../paths';
import type { ItemRef } from '../types';
import '../learn.css';

export default function NotePage() {
  const t = useT();
  const ref = (useParams().ref ?? '') as ItemRef;
  const load = useCallback(async () => ({ title: (await findItem(ref))?.title }), [ref]);
  const loaded = useLoaded(load);
  // Unsaved words live here, outside the gate, so that they survive the private space locking itself.
  const [draft, setDraft] = useState<string>();
  if (!loaded) return null;
  const title = loaded.title;
  return (
    <>
      <PageHeader
        title={title ? t('learn.notes.about', { title }) : t('learn.notes')}
        intro={t('learn.notes.intro')}
        back={title ? { to: pathOf(ref), label: t('common.back') } : { to: '/learn/notes', label: t('learn.notes') }}
      />
      <VaultGate><Editor item={ref} title={title} draft={draft} setDraft={setDraft} /></VaultGate>
      {title && <p className="learn-note-link"><ButtonLink variant="quiet" to={pathOf(ref)}>{t('learn.notes.open')}</ButtonLink></p>}
    </>
  );
}

function Editor({ item, title, draft, setDraft }: { item: ItemRef; title?: string; draft?: string; setDraft: (text?: string) => void }) {
  const t = useT();
  const toast = useToast();
  const [saved, setSaved] = useState<{ title: string; text: string }>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    let current = true;
    notes.get(item).then(
      (n) => {
        if (!current) return;
        setSaved({ title: title ?? n?.title ?? '', text: n?.text ?? '' });
      },
      () => current && setError(t('learn.notes.failed')),
    );
    return () => {
      current = false;
    };
  }, [item, title, t]);
  if (!saved && !error) return null;
  const text = draft ?? saved?.text ?? '';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await saveNote(item, saved?.title ?? title ?? '', text);
      setSaved({ title: saved?.title ?? title ?? '', text });
      setDraft(undefined);
      setError(undefined);
      toast(t('common.saved'));
    } catch {
      setError(t('learn.notes.failed')); // The words stay in the field.
    }
  };
  return (
    <form className="ll-stack ll-measure" onSubmit={(e) => void submit(e)}>
      <TextArea label={t('learn.notes.label')} rows={10} value={text} onChange={(e) => setDraft(e.target.value)} error={error} />
      <div><Button type="submit" variant="primary">{t('common.save')}</Button></div>
    </form>
  );
}
