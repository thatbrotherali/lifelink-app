import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '@/core';
import { Button, Dialog, useToast } from '@/ui';
import { forget } from '../state';

export function DeleteStart() {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const remove = async () => {
    // First away from the page, which would otherwise lead to the beginning when its record is gone.
    await navigate('/learn');
    await forget().then(() => toast(t('learn.place.delete.done')), () => toast(t('learn.place.delete.failed')));
  };
  return (
    <>
      <Button variant="quiet" icon={Trash2} onClick={() => setAsking(true)}>{t('learn.place.delete')}</Button>
      {asking && (
        <Dialog
          title={t('learn.place.delete.title')}
          onClose={() => setAsking(false)}
          actions={
            <>
              <Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button>
              <Button variant="danger" onClick={() => void remove()}>{t('common.delete')}</Button>
            </>
          }
        >
          <p>{t('learn.place.delete.body')}</p>
        </Dialog>
      )}
    </>
  );
}
