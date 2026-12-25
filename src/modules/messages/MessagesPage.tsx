import { MessagesSquare } from 'lucide-react';
import { useT } from '@/core';
import { BuildingPage } from '@/ui';

export default function MessagesPage() {
  const t = useT();
  return (
    <BuildingPage
      icon={MessagesSquare}
      title={t('messages.name')}
      intro={t('messages.intro')}
      planned={[
        { title: t('messages.planned.1.title'), detail: t('messages.planned.1.detail') },
        { title: t('messages.planned.2.title'), detail: t('messages.planned.2.detail') },
        { title: t('messages.planned.3.title'), detail: t('messages.planned.3.detail') },
      ]}
    />
  );
}
