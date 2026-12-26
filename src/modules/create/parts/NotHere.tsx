import { FileQuestion } from 'lucide-react';
import { useT } from '@/core';
import { EmptyState, PageHeader } from '@/ui';

/** For an address that names something that does not exist, or no longer does. */
export function NotHere() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('create.name')} back={{ to: '/create', label: t('create.name') }} />
      <EmptyState icon={FileQuestion} title={t('create.notHere')}><p>{t('create.notHereDetail')}</p></EmptyState>
    </>
  );
}
