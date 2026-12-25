import { Compass } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink, EmptyState, PageHeader } from '@/ui';

export function NotFound() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('app.notFound.title')} />
      <EmptyState icon={Compass} title={t('app.notFound.body')} action={<ButtonLink to="/" variant="primary">{t('building.home')}</ButtonLink>} />
    </>
  );
}
