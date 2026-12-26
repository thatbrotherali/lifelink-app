import { formatDate, useT } from '@/core';
import { Card } from '@/ui';
import type { Book, Omitted } from '../library';
import { Facts } from './Items';

/** Everything the file says about its own origin, or that it says nothing. */
export function BookDetails({ book: b }: { book: Book }) {
  const t = useT();
  const rows: [string, React.ReactNode][] = [
    [t('learn.file.creator'), b.creator ?? t('learn.file.noCreator')],
    ...(b.publisher ? [[t('learn.file.publisher'), b.publisher] as [string, string]] : []),
    ...(b.language ? [[t('learn.item.language'), languageName(b.language)] as [string, string]] : []),
    [
      t('learn.item.licence'),
      b.rights || b.licenceUrl ? (
        <>
          {b.rights}
          {b.licenceUrl && !b.rights?.includes(b.licenceUrl) && <span className="learn-facts__line learn-address">{b.licenceUrl.replace(/^https?:\/\//, '')}</span>}
          {b.licenceInText && <span className="learn-facts__note">{t('learn.file.licenceInText')}</span>}
        </>
      ) : (
        t('learn.file.noLicence')
      ),
    ],
    [t('learn.file.name'), <span key="n" className="learn-address">{b.fileName}</span>],
    [t('learn.file.added'), formatDate(b.addedAt)],
  ];
  return (
    <Card title={t('learn.file.details')}>
      <p className="ll-muted ll-small learn-facts__before">{t('learn.file.unchecked')}</p>
      <Facts rows={rows} />
    </Card>
  );
}

function languageName(code: string): string {
  try {
    return new Intl.DisplayNames('en', { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function OmittedCard({ omitted }: { omitted: Omitted }) {
  const t = useT();
  const kinds = (['media', 'forms', 'pictures', 'formulas', 'activities'] as const).filter((k) => omitted[k] > 0);
  if (kinds.length === 0) return null;
  return (
    <Card title={t('learn.file.omitted')}>
      <ul className="learn-plain">{kinds.map((k) => <li key={k}>{t(`learn.file.omitted.${k}`, { count: omitted[k] })}</li>)}</ul>
    </Card>
  );
}
