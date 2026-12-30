import { CircleCheck, HandHeart, LifeBuoy, Newspaper, Search } from 'lucide-react';
import { Link } from 'react-router';
import { formatDate, useT } from '@/core';
import { Avatar, DemoTag } from '@/ui';
import type { Copy, Kind, Moment } from '../store';
import { Out } from './Out';

export const ICONS = { news: Newspaper, need: LifeBuoy, offer: HandHeart, found: Search } as const satisfies Record<Kind, unknown>;
const COLOURS = ['ice', 'moss', 'clay', 'plum', 'sand', 'steel'] as const;
export const colourOf = (name: string) => COLOURS[[...name].reduce((a, c) => a + c.codePointAt(0)!, 0) % COLOURS.length]!;

/** A Moment as others see it. */
export function Shown({ copy, mine }: { copy: Copy; mine?: string }) {
  const t = useT();
  const from = mine ?? (copy.from || t('moments.someone'));
  const Icon = ICONS[copy.kind];
  return (
    <>
      <header className="moment__from">
        <Avatar name={from} colour={colourOf(from)} />
        <div><strong>{from}</strong><span>{formatDate(new Date(copy.at), { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
      </header>
      {copy.kind !== 'news' && <p className="moment__kind" data-kind={copy.kind}><Icon size={18} aria-hidden />{t(`moments.kind.${copy.kind}`)}</p>}
      {copy.text && <p className="moment__text">{copy.text}</p>}
      {copy.photo && <img className="moment__photo" src={copy.photo.data} alt={copy.photo.alt || t('moments.photo.noWords')} />}
      {copy.found && (
        <div className="moment__found">
          <span><strong>{copy.found.title}</strong>{copy.found.by && <span>{copy.found.by}</span>}</span>
          {copy.found.to ? <Link className="ll-button ll-button--secondary" to={copy.found.to}>{t('moments.found.open')}</Link> : copy.found.link ? <Out url={copy.found.link} label={t('moments.found.open')} /> : null}
        </div>
      )}
    </>
  );
}
export function MomentCard({ moment: m, replies }: { moment: Moment; replies: number }) {
  const t = useT();
  return (
    <article className="moment" data-kind={m.copy.kind}>
      <Shown copy={m.copy} mine={m.own ? t('moments.you') : undefined} />
      <footer>
        {m.demo ? <DemoTag /> : m.own ? <span>{m.shared ? t('moments.sharedWith', { who: m.audience?.join(', ') || t('moments.someone') }) : t('moments.notShared')}</span> : <span>{t('moments.unverified')}</span>}
        {m.sorted && <span className="moment__sorted"><CircleCheck size={18} aria-hidden />{t('moments.sorted')}</span>}
        <Link className="ll-button ll-button--secondary" to={`/moments/item/${m.copy.id}`} aria-label={t(m.own ? 'moments.look.label' : 'moments.reply.to', { name: m.copy.from || t('moments.someone') })}>
          {m.own ? (replies ? t('moments.replies', { count: replies }) : t('moments.look')) : t(m.copy.kind === 'need' ? 'moments.canHelp' : 'moments.reply')}
        </Link>
      </footer>
    </article>
  );
}
