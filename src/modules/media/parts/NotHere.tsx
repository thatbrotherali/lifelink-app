import { FileQuestion } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink, EmptyState, PageHeader } from '@/ui';

export function NotHere() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('media.name')} back={{ to: '/media', label: t('media.name') }} />
      <EmptyState icon={FileQuestion} title={t('media.gone')} action={<ButtonLink to="/media">{t('media.gone.go')}</ButtonLink>}><p>{t('media.gone.body')}</p></EmptyState>
    </>
  );
}
