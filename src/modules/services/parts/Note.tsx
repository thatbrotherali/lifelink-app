import { formatDate, useT } from '@/core';

/** The one note about limits, at the end of a page. */
export function Note({ checked }: { checked?: string }) {
  const t = useT();
  return <p className="ll-muted ll-small ll-measure">{checked ? t('services.note.checked', { date: formatDate(checked) }) : t('services.note.new')} {t('services.note')}</p>;
}
