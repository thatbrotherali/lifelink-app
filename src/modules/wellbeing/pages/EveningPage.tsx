import { useT } from '@/core';
import { ButtonLink, Card, Listen, PageHeader } from '@/ui';
import { Support } from '../parts/Support';
import '../wellbeing.css';

export default function EveningPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('wellbeing.evening')} intro={t('wellbeing.evening.intro')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <div className="wellbeing-listen"><Listen /></div>
        <Card title={t('wellbeing.evening.ideas')}>
          <ul className="wellbeing-points">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`wellbeing.evening.${n}`)}</li>)}</ul>
        </Card>
        <Card title={t('wellbeing.evening.reminder')}><p>{t('wellbeing.evening.reminderBody')}</p></Card>
        <div><ButtonLink to="/wellbeing/breathing">{t('wellbeing.breathing')}</ButtonLink></div>
        <Support />
      </div>
    </>
  );
}
