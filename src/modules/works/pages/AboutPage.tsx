import { useT } from '@/core';
import { Card, Listen, PageHeader } from '@/ui';
import '../works.css';

export default function AboutPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('works.about')} back={{ to: '/works', label: t('works.name') }} />
      <div className="ll-stack ll-measure">
        <div><Listen /></div>
        <Card title={t('works.how')}><ol className="works-steps">{(['post', 'down', 'do', 'confirm'] as const).map((x) => <li key={x}>{t(`works.how.${x}`)}</li>)}</ol></Card>
        {(['signed', 'fair', 'safe', 'board', 'device'] as const).map((x) => <Card key={x} title={t(`works.about.${x}`)}><p>{t(`works.about.${x}.body`)}</p></Card>)}
      </div>
    </>
  );
}
