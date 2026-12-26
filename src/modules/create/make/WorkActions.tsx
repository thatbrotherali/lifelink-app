import { Download, Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '@/core';
import { platform } from '@/platform';
import { Button, Dialog, useToast } from '@/ui';
import type { SaveState } from './useAutosave';
import { removeWork } from './works';

/** Save as an ordinary file, share through the device, delete. `file` is made only when it is needed. */
export function WorkActions({ id, state, empty, file, onDrop }: { id: string; state: SaveState; empty: boolean; file: () => Promise<File>; onDrop: () => Promise<unknown> }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const attempt = (work: () => Promise<void>) => void work().catch(() => toast(t('create.failed')));
  const share = async () => {
    const f = await file();
    if (!platform.share.canShareFile(f)) return toast(t('create.make.noShare'));
    if ((await platform.share.shareFile(f)) === 'failed') toast(t('create.make.noShare'));
  };
  const save = async () => {
    const f = await file();
    platform.files.save(f.name, f);
  };
  const remove = async () => {
    await onDrop();
    await removeWork(id);
    await navigate('/create/make', { replace: true });
  };
  return (
    <div className="ll-stack-s">
      <p role="status" className="ll-small create-work__state" data-failed={state === 'failed' || undefined}>{state !== 'idle' && t(`create.make.state.${state}`)}</p>
      <div className="ll-row">
        <Button icon={Download} disabled={empty} onClick={() => attempt(save)}>{t('create.make.export')}</Button>
        <Button icon={Share2} disabled={empty} onClick={() => attempt(share)}>{t('create.make.share')}</Button>
        <Button variant="quiet" icon={Trash2} onClick={() => (empty ? attempt(remove) : setAsking(true))}>{t('common.delete')}</Button>
      </div>
      <p className="ll-muted ll-small">{t('create.make.fileNote')}</p>
      {asking && (
        <Dialog
          title={t('create.make.deleteTitle')} onClose={() => setAsking(false)}
          actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => attempt(remove)}>{t('common.delete')}</Button></>}
        >
          <p>{t('create.make.deleteBody')}</p>
        </Dialog>
      )}
    </div>
  );
}
