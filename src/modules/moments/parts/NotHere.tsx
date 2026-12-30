import { FileQuestion } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink, EmptyState, PageHeader } from '@/ui';

export function NotHere() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('moments.name')} back={{ to: '/moments', label: t('moments.name') }} />
      <EmptyState icon={FileQuestion} title={t('moments.gone')} action={<ButtonLink to="/moments">{t('moments.back')}</ButtonLink>}><p>{t('moments.gone.body')}</p></EmptyState>
    </>
  );
}
