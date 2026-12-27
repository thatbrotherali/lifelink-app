import { useEffect, useState, type ReactNode } from 'react';
import { recordFacts, useT, useVaultStatus } from '@/core';
import { VaultGate } from '@/ui';

/** The passcode, asked for with words about what waits behind it. Confirmed hours are known before it opens. */
export function RecordGate({ children }: { children: ReactNode }) {
  const t = useT();
  const open = useVaultStatus() === 'unlocked';
  const [hours, setHours] = useState<number>();
  useEffect(() => {
    if (open) return;
    let current = true;
    void recordFacts().then((f) => current && setHours(f.reduce((sum, x) => sum + (x.proof?.hours ?? 0), 0)));
    return () => { current = false; };
  }, [open]);
  if (!open && hours === undefined) return <p>{t('common.loading')}</p>;
  const waiting = hours
    ? { unset: t('record.waits.unset.hours', { count: hours }), locked: t('record.waits.locked.hours', { count: hours }) }
    : { unset: t('record.waits.unset'), locked: t('record.waits.locked') };
  return <VaultGate waiting={waiting}>{children}</VaultGate>;
}
