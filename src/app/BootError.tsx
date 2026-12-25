import { useT } from '@/core';
import { Button } from '@/ui';

export function BootError() {
  const t = useT();
  return (
    <main className="ll-stack" style={{ padding: 'var(--s5)', maxWidth: '40rem' }}>
      <h1>{t('app.boot.title')}</h1>
      <p>{t('app.boot.body')}</p>
      <div><Button variant="primary" onClick={() => location.reload()}>{t('common.tryAgain')}</Button></div>
    </main>
  );
}
