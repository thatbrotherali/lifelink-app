import { BookOpen } from 'lucide-react';
import { useT } from '@/core';
import { BuildingPage } from '@/ui';

export default function LearnPage() {
  const t = useT();
  return (
    <BuildingPage
      icon={BookOpen}
      title={t('learn.name')}
      intro={t('learn.intro')}
      planned={[
        { title: t('learn.planned.1.title'), detail: t('learn.planned.1.detail') },
        { title: t('learn.planned.2.title'), detail: t('learn.planned.2.detail') },
        { title: t('learn.planned.3.title'), detail: t('learn.planned.3.detail') },
      ]}
    />
  );
}
