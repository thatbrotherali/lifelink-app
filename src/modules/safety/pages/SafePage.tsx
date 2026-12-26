import { Navigate, useParams } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, PageHeader } from '@/ui';
import { useAlert } from '../alert';
import { useDetails } from '../details';
import { AlertView, ConfirmedLine, TestBanner } from '../parts/AlertView';
import { EmergencyCall } from '../parts/EmergencyCall';
import '../safety.css';

export default function SafePage() {
  const t = useT();
  const { key = '' } = useParams();
  const alert = useAlert(key);
  const state = useDetails();
  if (alert === null || (alert && !alert.safe) || (state.status !== 'loading' && state.status !== 'ready')) return <Navigate to="/safety" replace />;
  return (
    <>
      <PageHeader title={t('safety.safe.title')} intro={t('safety.safe.intro')} back={{ to: '/safety', label: t('safety.name') }} />
      {alert && state.status === 'ready' && (
        <div className="safety-alert">
          {alert.test && <TestBanner />}
          <EmergencyCall />
          <ConfirmedLine alert={alert} purpose="safe" />
          <AlertView alert={alert} details={state.details} purpose="safe" />
          <div><ButtonLink to="/safety">{t('safety.safe.done')}</ButtonLink></div>
        </div>
      )}
    </>
  );
}
