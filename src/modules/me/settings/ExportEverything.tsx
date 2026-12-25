import { useState } from 'react';
import { buildExport, useT, useVaultStatus, type ExportFile } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, Dialog, UnlockForm, useToast } from '@/ui';
import { Setting } from './Setting';

export function ExportEverything() {
  const t = useT();
  const toast = useToast();
  const vaultStatus = useVaultStatus();
  const [partial, setPartial] = useState<ExportFile>();
  const [unlocking, setUnlocking] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = (file: ExportFile) => {
    const day = file.exportedAt.slice(0, 10);
    platform.files.save(`lifelink-export-${day}.json`, new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
    setPartial(undefined);
    toast(t('me.settings.export.done'));
  };
  const run = async () => {
    setFailed(false);
    setUnlocking(false);
    try {
      const file = await buildExport();
      if (file.complete) save(file);
      else setPartial(file); // The member decides whether a copy with gaps is good enough.
    } catch {
      setFailed(true);
    }
  };

  const locked = partial?.omitted.some((o) => o.reason === 'locked') && vaultStatus === 'locked';
  const unreadable = partial?.omitted.filter((o) => o.reason === 'unreadable').map((o) => o.store) ?? [];
  return (
    <>
      <Setting title={t('me.settings.export')} detail={t('me.settings.export.detail')}>
        <Button onClick={() => void run()}>{t('me.settings.export.action')}</Button>
      </Setting>
      {failed && <Banner tone="danger" live>{t('me.settings.export.failed')}</Banner>}
      {partial && (
        <Dialog
          title={t('me.settings.export.partialTitle')}
          onClose={() => setPartial(undefined)}
          actions={
            !unlocking && (
              <>
                <Button onClick={() => save(partial)}>{t('me.settings.export.anyway')}</Button>
                {locked && <Button variant="primary" onClick={() => setUnlocking(true)}>{t('vault.unlock')}</Button>}
              </>
            )
          }
        >
          {unlocking ? (
            <UnlockForm onDone={() => { setPartial(undefined); void run(); }} />
          ) : (
            <>
              {locked && <p>{t('me.settings.export.locked')}</p>}
              {unreadable.length > 0 && <p>{t('me.settings.export.unreadable', { stores: unreadable.join(', ') })}</p>}
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
