import { CircleAlert, RotateCcw } from 'lucide-react';
import { Component, Suspense, type ReactNode } from 'react';
import { t } from '@/core/i18n';
import { Banner, Button, ButtonLink, EmptyState, PageHeader } from '@/ui';

interface Props {
  name: string;
  /** For Home cards: a one-line message instead of a page. */
  compact?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}

/** Keeps a module's failure inside the module. Also covers its loading state. */
export class ModuleBoundary extends Component<Props, { error?: Error }> {
  override state: { error?: Error } = {};
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }
  override render() {
    const { name, compact, onRetry, children } = this.props;
    const { error } = this.state;
    if (!error) return <Suspense fallback={compact ? null : <PageLoading />}>{children}</Suspense>;
    if (compact) return <Banner tone="warn">{t('app.error.card', { name })}</Banner>;
    const retry = () => {
      onRetry?.();
      this.setState({ error: undefined });
    };
    return (
      <>
        <PageHeader title={name} />
        <EmptyState
          icon={CircleAlert}
          title={t('app.error.title', { name })}
          action={
            <div className="ll-row">
              <Button variant="primary" icon={RotateCcw} onClick={retry}>{t('common.tryAgain')}</Button>
              <ButtonLink to="/">{t('building.home')}</ButtonLink>
            </div>
          }
        >
          <p>{t('app.error.body')}</p>
          <details>
            <summary>{t('app.error.details')}</summary>
            <code>{error.message}</code>
          </details>
        </EmptyState>
      </>
    );
  }
}

export function PageLoading() {
  return <p className="shell-loading" role="status">{t('common.loading')}</p>;
}
