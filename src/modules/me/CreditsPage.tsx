import { formatDate, formatNumber, useStore, useT } from '@/core';
import { Banner, Button, Card, DemoTag, ListRow, PageHeader } from '@/ui';
import { balanceOf, credits, EARN, record, SPEND } from './credits';
import './me.css';

const signed = (n: number) => formatNumber(n, { signDisplay: 'always' });

export default function CreditsPage() {
  const t = useT();
  const { entries } = useStore(credits);
  const balance = balanceOf(entries);
  return (
    <>
      <PageHeader title={t('me.credits.title')} intro={t('me.credits.intro')} back={{ to: '/me', label: t('me.name') }} actions={<DemoTag />} />
      <div className="me-layout">
        <div className="ll-stack">
          <Banner tone="warn" title={t('me.credits.demoTitle')}>{t('me.credits.demoBody')}</Banner>
          <Card title={t('me.credits.balance')} action={<DemoTag />}>
            <p className="me-balance" aria-live="polite"><strong>{t('me.credits.amount', { count: balance })}</strong></p>
          </Card>
          <section className="me-examples" aria-labelledby="earn">
            <h2 id="earn">{t('me.credits.earn')}</h2>
            {Object.entries(EARN).map(([id, amount]) => (
              <Button key={id} onClick={() => void record(id as keyof typeof EARN)}>
                <span>{t(`me.credits.${id}`)}</span><span>{signed(amount)}</span>
              </Button>
            ))}
          </section>
          <section className="me-examples" aria-labelledby="spend">
            <h2 id="spend">{t('me.credits.spend')}</h2>
            {Object.entries(SPEND).map(([id, amount]) => (
              <Button key={id} disabled={balance < amount} onClick={() => void record(id as keyof typeof SPEND)}>
                <span>{t(`me.credits.${id}`)}</span>
                <span>{balance < amount ? t('me.credits.notEnough', { count: amount - balance }) : signed(-amount)}</span>
              </Button>
            ))}
          </section>
          <p className="ll-small ll-muted">{t('me.credits.health')}</p>
        </div>
        <Card
          flush={entries.length > 0}
          title={entries.length > 0 ? undefined : t('me.credits.history')}
        >
          {entries.length === 0 ? (
            <p className="ll-muted">{t('me.credits.empty')}</p>
          ) : (
            <>
              <div className="ll-card__head" style={{ padding: 'var(--s3) var(--s4) 0', margin: 0 }}>
                <h2>{t('me.credits.history')}</h2>
                <Button variant="quiet" onClick={() => void credits.clear()}>{t('me.credits.reset')}</Button>
              </div>
              <ul className="ll-list">
                {[...entries].reverse().map(({ key, value }) => (
                  <ListRow
                    key={key}
                    title={t(`me.credits.${value.activity}`)}
                    detail={formatDate(value.at, { dateStyle: 'medium', timeStyle: 'short' })}
                    end={<span className="me-amount">{signed(value.amount)}</span>}
                  />
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
