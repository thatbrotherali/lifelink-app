import { useState } from 'react';
import { getStore, useStore, useT } from '@/core';
import { Button, Checkbox, Dialog } from '@/ui';

/** Whose sound or films the member said LifeLink may fetch without asking again. */
export const agreed = getStore<true>('create', 'agreed');

/**
 * Playing something from elsewhere shows the member's internet address to whoever sends it.
 * So the member hears who that is before anything is asked of them, and can settle it once.
 */
export function useAskFirst() {
  const { status, entries } = useStore(agreed);
  const [asking, setAsking] = useState<{ who: string; go: () => void }>();
  const ask = (who: string, go: () => void) => {
    if (status === 'ready' && entries.some((e) => e.key === who)) go();
    else setAsking({ who, go });
  };
  const dialog = asking && <Ask who={asking.who} go={asking.go} onClose={() => setAsking(undefined)} />;
  return { ask, dialog };
}

function Ask({ who, go, onClose }: { who: string; go: () => void; onClose: () => void }) {
  const t = useT();
  const [always, setAlways] = useState(false);
  return (
    <Dialog
      title={t('create.ask.title', { who })}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('create.ask.no')}</Button>
          <Button
            variant="primary"
            onClick={() => {
              if (always) void agreed.put(who, true).catch(() => undefined);
              onClose();
              go();
            }}
          >{t('create.ask.play')}</Button>
        </>
      }
    >
      <div className="ll-stack-s">
        <p>{t('create.ask.body', { who })}</p>
        <Checkbox label={t('create.ask.always', { who })} checked={always} onChange={setAlways} />
      </div>
    </Dialog>
  );
}
