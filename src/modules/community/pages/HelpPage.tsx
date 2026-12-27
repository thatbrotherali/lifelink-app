import { Hammer, Plus } from 'lucide-react';
import { useT } from '@/core';
import { Choice, PageHeader } from '@/ui';

/** Volunteering used to be made here. There is one place for it now. */
export default function HelpPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('community.help')} intro={t('community.help.body')} back={{ to: '/community', label: t('community.name') }} />
      <ul className="ll-choices ll-measure" data-large>
        <Choice icon={Hammer} tint="works-soft" title={t('community.help.see')} to="/works" />
        <Choice icon={Plus} tint="works-soft" title={t('community.help.post')} to="/works/new" />
      </ul>
    </>
  );
}
