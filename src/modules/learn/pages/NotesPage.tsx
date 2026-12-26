import { NotebookPen } from 'lucide-react';
import { formatDate, useStore, useT } from '@/core';
import { EmptyState, ListRow, PageHeader, VaultGate } from '@/ui';
import { notes } from '../notes';
import { notesPath } from '../paths';
import type { ItemRef } from '../types';
import '../learn.css';

export default function NotesPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('learn.notes')} intro={t('learn.notes.intro')} back={{ to: '/learn', label: t('learn.back') }} />
      <VaultGate><List /></VaultGate>
    </>
  );
}

function List() {
  const t = useT();
  const { status, entries } = useStore(notes);
  if (status !== 'ready') return null;
  if (entries.length === 0) return <EmptyState icon={NotebookPen} title={t('learn.notes.empty')}><p>{t('learn.notes.emptyDetail')}</p></EmptyState>;
  return (
    <ul className="ll-list ll-card ll-card--flush ll-measure">
      {[...entries].sort((a, b) => b.value.at.localeCompare(a.value.at)).map(({ key, value }) => (
        <ListRow key={key} title={value.title} detail={`${formatDate(value.at)}. ${value.text.slice(0, 80)}`} to={notesPath(key as ItemRef)} />
      ))}
    </ul>
  );
}
