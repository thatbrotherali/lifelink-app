import { Music } from 'lucide-react';
import { useT } from '@/core';
import { BuildingPage } from '@/ui';

export default function CreatePage() {
  const t = useT();
  return (
    <BuildingPage
      icon={Music}
      title={t('create.name')}
      intro={t('create.intro')}
      planned={[
        { title: t('create.planned.1.title'), detail: t('create.planned.1.detail') },
        { title: t('create.planned.2.title'), detail: t('create.planned.2.detail') },
        { title: t('create.planned.3.title'), detail: t('create.planned.3.detail') },
        { title: t('create.planned.4.title'), detail: t('create.planned.4.detail') },
      ]}
    />
  );
}
