import { BookOpenText, HandHeart, Handshake, LockKeyhole, Store } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink, Card, DemoTag, ListRow, PageHeader, Tag } from '@/ui';
import '../market.css';

const LISTINGS = ['seedlings', 'cards', 'lessons'] as const;

export default function FrontPage() {
  const t = useT();
  return (
    <div className="market">
      <PageHeader title={t('market.name')} intro={t('market.intro')} />
      <section className="market-hero" aria-labelledby="market-credits">
        <div className="ll-row"><h2 id="market-credits">{t('market.credits')}</h2><DemoTag /></div>
        <p>{t('market.hero')}</p>
        <div className="ll-row"><ButtonLink to="/market/credits" variant="primary" icon={HandHeart}>{t('market.tryIt')}</ButtonLink></div>
      </section>
      <div className="market-columns">
        <Card flush>
          <ul className="ll-list">
            <ListRow icon={Handshake} title={t('market.join')} detail={t('market.join.row')} to="/market/join" />
            <ListRow icon={BookOpenText} title={t('market.ledger')} detail={t('market.ledger.row')} to="/market/ledger" />
            <ListRow icon={LockKeyhole} title={t('market.rules')} detail={t('market.rules.row')} to="/market/rules" />
          </ul>
        </Card>
        <Card title={t('market.listings')} action={<DemoTag />}>
          <p className="ll-muted ll-small">{t('market.listings.note')}</p>
          <ul className="ll-list">
            {LISTINGS.map((id) => (
              <ListRow key={id} icon={Store} title={t(`market.listing.${id}`)} detail={t(`market.listing.${id}.from`)} end={<strong>{t(`market.listing.${id}.price`)}</strong>} />
            ))}
            <ListRow icon={Store} title={t('market.ad')} detail={t('market.ad.from')} end={<Tag>{t('market.ad.tag')}</Tag>} />
          </ul>
        </Card>
      </div>
    </div>
  );
}
