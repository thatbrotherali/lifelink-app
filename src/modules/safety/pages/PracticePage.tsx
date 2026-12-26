import { useT } from '@/core';
import { ButtonLink, PageHeader } from '@/ui';
import { isReady, useDetails } from '../details';
import { TestBanner } from '../parts/AlertView';
import { AskPanel } from '../parts/AskPanel';
import { EmergencyCall } from '../parts/EmergencyCall';
import { usePosition } from '../position';
import './AlertPage';
import '../safety.css';

export default function PracticePage() {
  const t = useT();
  const state = useDetails();
  const mine = state.status === 'ready' && isReady(state.details) ? state.details : undefined;
  usePosition({ on: !!mine, ask: false });
  return (
    <>
      <PageHeader title={t('safety.practice.title')} intro={t('safety.practice.intro')} back={{ to: '/safety', label: t('safety.name') }} />
      <div className="safety-alert">
        <TestBanner />
        <EmergencyCall brief test />
        <ul className="safety-points">
          <li>{t('safety.practice.1')}</li>
          <li>{t('safety.practice.2')}</li>
          {mine?.contacts.some((c) => c.address) && <li>{t('safety.practice.3')}</li>}
        </ul>
        {mine ? <AskPanel details={mine} test /> : state.status !== 'loading' && <div><ButtonLink to="/safety/setup" variant="primary">{t('safety.unset.go')}</ButtonLink></div>}
      </div>
    </>
  );
}
