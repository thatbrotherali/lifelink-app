import { UsersRound } from 'lucide-react';
import { useT } from '@/core';
import { BuildingPage } from '@/ui';

export default function CommunityPage() {
  const t = useT();
  return (
    <BuildingPage
      icon={UsersRound}
      title={t('community.name')}
      intro={t('community.intro')}
      planned={[
        { title: t('community.planned.1.title'), detail: t('community.planned.1.detail') },
        { title: t('community.planned.2.title'), detail: t('community.planned.2.detail') },
        { title: t('community.planned.3.title'), detail: t('community.planned.3.detail') },
        { title: t('community.planned.4.title'), detail: t('community.planned.4.detail') },
      ]}
    />
  );
}
