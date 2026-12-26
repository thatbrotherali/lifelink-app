import { CircleCheck } from 'lucide-react';
import { formatDate, formatNumber, useStore, useT } from '@/core';
import { ButtonLink, Card, DemoTag, EmptyState, ListRow, PageHeader } from '@/ui';
import { addsUp, totals } from '../ledger';
import { moves } from '../trial';
import '../market.css';

export default function LedgerPage() {
  const t = useT();
  const { entries, status } = useStore(moves);
  const all = entries.map((e) => e.value);
  const sum = totals(all);
  if (status === 'loading') return null;
  return (
    <div className="market">
      <PageHeader title={t('market.ledger')} intro={t('market.ledger.intro')} back={{ to: '/market', label: t('market.name') }} actions={<DemoTag />} />
      {all.length === 0 ? (
        <EmptyState icon={CircleCheck} title={t('market.ledger.empty')} action={<ButtonLink to="/market/credits">{t('market.tryIt')}</ButtonLink>} />
      ) : (
        <div className="market-columns">
          <Card title={t('market.ledger.totals')}>
            <dl className="market-totals">
              {(['hours', 'issued', 'used', 'given', 'held', 'retired'] as const).map((k) => (
                <div key={k}><dt>{t(`market.total.${k}`)}</dt><dd>{formatNumber(sum[k])}</dd></div>
              ))}
            </dl>
            {addsUp(sum) && (
              <p className="market-check"><CircleCheck size={20} aria-hidden />{t('market.ledger.addsUp', { issued: sum.issued, held: sum.held, retired: sum.retired })}</p>
            )}
          </Card>
          <Card title={t('market.ledger.moves')}>
            <p className="ll-muted ll-small">{t('market.ledger.noNames')}</p>
            <ul className="ll-list">
              {[...entries].reverse().map(({ key, value }) => (
                <ListRow key={key} title={t(`market.move.${value.kind}`)} detail={formatDate(value.at, { dateStyle: 'medium' })} end={<strong>{formatNumber(value.amount)}</strong>} />
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
