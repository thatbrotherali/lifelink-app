import { useNavigate, useParams } from 'react-router';
import { alerts, useQuiet, useT } from '@/core';
import { Banner, Button, ButtonLink, PageHeader } from '@/ui';
import { addStep, changeAlert, useAlert } from '../alert';
import { useDetails } from '../details';
import { AlertView, ConfirmedLine, TestBanner } from '../parts/AlertView';
import { EmergencyCall } from '../parts/EmergencyCall';
import { useConfirm } from '../parts/useConfirm';
import { setQuiet } from '../quiet';
import '../safety.css';

export default function AlertPage() {
  const t = useT();
  const navigate = useNavigate();
  const { key = '' } = useParams();
  const alert = useAlert(key);
  const state = useDetails();
  const details = state.status === 'ready' ? state.details : undefined;
  const quiet = useQuiet();
  const safe = useConfirm(details, (c) => {
    changeAlert(key, (a) => ({ ...a, safe: c, endedAt: new Date().toISOString() }));
    if (alerts.isQuiet()) void setQuiet(false);
    void navigate(`/safety/alert/${encodeURIComponent(key)}/safe`, { replace: true });
  });
  if (alert === undefined || state.status === 'loading') return <PageHeader title={t('safety.alert.title')} back={{ to: '/safety', label: t('safety.name') }} />;
  if (!alert || !details)
    return (
      <>
        <PageHeader title={t('safety.alert.title')} back={{ to: '/safety', label: t('safety.name') }} />
        <div className="ll-stack ll-measure"><EmergencyCall /><Banner tone="warn">{t('safety.alert.missing')}</Banner></div>
      </>
    );
  return (
    <>
      <PageHeader title={t(alert.test ? 'safety.alert.testTitle' : 'safety.alert.title')} back={{ to: '/safety', label: t('safety.name') }} />
      <div className="safety-alert">
        {alert.test && <TestBanner />}
        <EmergencyCall onCall={() => addStep(key, { what: 'call', purpose: 'sos', to: [t('safety.emergency.title')] })} />
        {alert.endedAt ? (
          <Banner title={t('safety.alert.ended')}><ButtonLink to="/safety">{t('safety.alert.back')}</ButtonLink></Banner>
        ) : (
          <>
            <ConfirmedLine alert={alert} purpose="sos" />
            {quiet && <Banner>{t('safety.quiet.on')}</Banner>}
            <AlertView alert={alert} details={details} purpose="sos" />
            <section className="safety-end" aria-labelledby="safety-end">
              <h2 id="safety-end">{t('safety.end.title')}</h2>
              {safe.asking ? safe.panel : (
                <div className="ll-stack">
                  <Button full onClick={safe.start}>{t('safety.end.safe')}</Button>
                  <p className="ll-muted">{t('safety.end.note')}</p>
                  <Button full variant="quiet" onClick={() => { changeAlert(key, (a) => ({ ...a, endedAt: new Date().toISOString() })); void navigate('/safety'); }}>
                    {t(alert.test ? 'safety.end.test' : 'safety.end.close')}
                  </Button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
