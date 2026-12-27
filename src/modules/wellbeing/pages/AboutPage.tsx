import { useT } from '@/core';
import { Listen, PageHeader } from '@/ui';
import { Support } from '../parts/Support';
import '../wellbeing.css';

const SECTIONS = ['medical', 'private', 'words', 'support', 'reminders', 'watches'];

export default function AboutPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('wellbeing.about')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <div className="wellbeing-listen"><Listen /></div>
        {SECTIONS.map((s) => <section key={s} className="ll-stack-s"><h2>{t(`wellbeing.about.${s}`)}</h2><p>{t(`wellbeing.about.${s}.body`)}</p></section>)}
        <Support />
      </div>
    </>
  );
}
