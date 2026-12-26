import { BellOff, EyeOff, Store, Tag } from 'lucide-react';
import { useT } from '@/core';
import { Card, ListRow, PageHeader } from '@/ui';
import '../market.css';

const RULES = [['stay', Store], ['private', EyeOff], ['quiet', BellOff], ['labelled', Tag]] as const;

export default function RulesPage() {
  const t = useT();
  return (
    <div className="market">
      <PageHeader title={t('market.rules')} intro={t('market.rules.intro')} back={{ to: '/market', label: t('market.name') }} />
      <Card flush className="ll-measure">
        <ul className="ll-list">
          {RULES.map(([id, icon]) => <ListRow key={id} icon={icon} title={t(`market.rule.${id}`)} detail={t(`market.rule.${id}.body`)} />)}
        </ul>
      </Card>
    </div>
  );
}
