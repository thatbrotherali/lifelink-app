import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useT } from '@/core';
import { Banner, PageHeader, VaultGate } from '@/ui';
import { DrawingWork } from '../make/DrawingWork';
import { SoundWork } from '../make/SoundWork';
import { TextWork } from '../make/TextWork';
import { media, works, type Media, type Work, type WorkKind } from '../make/works';
import { NotHere } from '../parts/NotHere';
import '../create.css';

const KINDS: WorkKind[] = ['text', 'drawing', 'sound'];

export default function WorkPage() {
  const t = useT();
  const { kind, id } = useParams();
  const k = KINDS.find((x) => x === kind);
  if (!k || !id || !/^[\w-]{8,64}$/.test(id)) return <NotHere />;
  return (
    <>
      <PageHeader title={t(`create.make.kind.${k}`)} back={{ to: '/create/make', label: t('create.make') }} />
      <VaultGate><Load kind={k} id={id} /></VaultGate>
    </>
  );
}

/** A new address simply has nothing saved yet. It is kept from the first change on. */
function Load({ kind, id }: { kind: WorkKind; id: string }) {
  const t = useT();
  const [found, setFound] = useState<{ work?: Work; media?: Media } | 'failed'>();
  useEffect(() => {
    let current = true;
    Promise.all([works.get(id), kind === 'text' ? undefined : media.get(id)]).then(
      ([work, m]) => current && setFound({ work, media: m }),
      () => current && setFound('failed'),
    );
    return () => {
      current = false;
    };
  }, [id, kind]);
  if (!found) return null;
  if (found === 'failed') return <Banner tone="warn">{t('create.make.unreadable')}</Banner>;
  const m = found.media;
  if (kind === 'text') return <TextWork id={id} work={found.work} />;
  if (kind === 'drawing') return <DrawingWork id={id} work={found.work} strokes={m && 'drawing' in m ? m.drawing.strokes : []} />;
  return <SoundWork id={id} work={found.work} sound={m && 'sound' in m ? m.sound : undefined} />;
}
