import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Dialog, PageHeader, useToast } from '@/ui';
import { isOwn, items, removeItem, type Item } from '../items';
import { NotHere, Origin } from '../parts/common';
import { Fields } from '../parts/Fields';
import { AnswerPoll, OwnPoll } from '../parts/PollParts';
import { SharePanel } from '../parts/SharePanel';
import '../community.css';

export default function ItemPage() {
  const id = useParams().id ?? '';
  const { status, entries } = useStore(items);
  const item = entries.find((e) => e.key === id)?.value;
  if (status === 'loading') return null;
  return item ? <ItemView id={id} item={item} /> : <NotHere />;
}

function ItemView({ id, item }: { id: string; item: Item }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const { content: c } = item;
  const own = isOwn(item);
  const remove = async () => {
    try {
      await removeItem(id);
      await navigate('/community', { replace: true });
    } catch {
      toast(t('community.failed'));
    }
  };
  return (
    <>
      <PageHeader title={c.title} intro={c.kind === 'offer' ? t(`community.offer.${c.direction}`) : t(`community.kind.${c.kind}`)} back={{ to: '/community', label: t('community.name') }} />
      <div className="community-item">
        <div className="ll-stack">
          {item.demo && <p><Origin item={item} /> {t('community.demo.item')}</p>}
          {!own && (
            <Banner tone="warn" title={item.from ? t('community.from', { name: item.from }) : t('community.fromUnknown')}>
              <p>{t('community.unverified', { date: formatDate(item.addedAt) })}</p>
            </Banner>
          )}
          <Fields content={c} />
          {own && !item.demo && c.kind === 'offer' && <Banner title={t('community.help.moved')}><p>{t('community.help.body')}</p><ButtonLink to={c.direction === 'need' ? '/works/new' : '/works'}>{t(c.direction === 'need' ? 'community.help.post' : 'community.help.see')}</ButtonLink></Banner>}
          {c.kind === 'poll' && (own ? <OwnPoll id={id} poll={c} /> : <AnswerPoll id={id} poll={c} from={item.from!} />)}
          <div className="ll-row">
            {own && !item.demo && c.kind !== 'poll' && <ButtonLink variant="quiet" icon={Pencil} to={`/community/item/${id}/edit`}>{t('common.edit')}</ButtonLink>}
            <Button variant="quiet" icon={Trash2} onClick={() => setAsking(true)}>{t('common.delete')}</Button>
          </div>
        </div>
        {!item.demo && <div className="ll-stack"><SharePanel id={id} item={item} /></div>}
      </div>
      {asking && (
        <Dialog
          title={t('community.delete.title')} onClose={() => setAsking(false)}
          actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => void remove()}>{t('common.delete')}</Button></>}
        >
          <p>{t('community.delete.body')}</p>
        </Dialog>
      )}
    </>
  );
}
