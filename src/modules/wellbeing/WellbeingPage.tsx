import { HeartPulse } from 'lucide-react';
import { useT } from '@/core';
import { BuildingPage } from '@/ui';

export default function WellbeingPage() {
  const t = useT();
  return (
    <BuildingPage
      icon={HeartPulse}
      title={t('wellbeing.name')}
      intro={t('wellbeing.intro')}
      planned={[
        { title: t('wellbeing.planned.1.title'), detail: t('wellbeing.planned.1.detail') },
        { title: t('wellbeing.planned.2.title'), detail: t('wellbeing.planned.2.detail') },
        { title: t('wellbeing.planned.3.title'), detail: t('wellbeing.planned.3.detail') },
        { title: t('wellbeing.planned.4.title'), detail: t('wellbeing.planned.4.detail') },
      ]}
    />
  );
}
