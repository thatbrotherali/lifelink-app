import { useT } from '@/core';
import { PageHeader } from '@/ui';
import { documents, Documents } from '../Documents';
import '../plan.css';

export default function ReadPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('plan.read')} intro={t('plan.read.intro')} back={{ to: '/plan', label: t('plan.name') }} />
      <div className="ll-stack plan">
        <p className="plan-free ll-measure">{t('plan.read.note')}</p>
        <section className="ll-stack-s ll-measure" aria-labelledby="read-start"><h2 id="read-start">{t('plan.read.start')}</h2><Documents list={documents.start} /></section>
        {(['whole', 'credits', 'centers', 'lifelink'] as const).map((g) => (
          <details key={g} className="plan-group ll-measure"><summary><h2>{t(`plan.read.${g}`)}</h2><span>{documents[g].length}</span></summary><Documents list={documents[g]} /></details>
        ))}
      </div>
    </>
  );
}
