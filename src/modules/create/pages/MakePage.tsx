import { AudioLines, FileText, Mic, PenLine, Brush } from 'lucide-react';
import { useNavigate } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Banner, Button, ListRow, PageHeader, VaultGate } from '@/ui';
import { clock } from '../format';
import { works, type WorkKind } from '../make/works';
import '../create.css';

const ICONS = { text: FileText, drawing: Brush, sound: AudioLines };

export default function MakePage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('create.make')} intro={t('create.make.intro')} back={{ to: '/create', label: t('create.name') }} />
      <VaultGate><Works /></VaultGate>
    </>
  );
}

function Works() {
  const t = useT();
  const navigate = useNavigate();
  const { status, entries } = useStore(works);
  const list = [...entries].sort((a, b) => b.value.updatedAt.localeCompare(a.value.updatedAt));
  const begin = (kind: WorkKind) => void navigate(`/create/make/${kind}/${crypto.randomUUID()}`);
  return (
    <div className="ll-stack create-make">
      <div className="create-make__new">
        <Button icon={PenLine} onClick={() => begin('text')}>{t('create.make.write')}</Button>
        <Button icon={Brush} onClick={() => begin('drawing')}>{t('create.make.draw')}</Button>
        <Button icon={Mic} onClick={() => begin('sound')}>{t('create.make.record')}</Button>
      </div>
      <h2>{t('create.make.yours')}</h2>
      {status === 'error' && <Banner tone="warn">{t('create.make.unreadable')}</Banner>}
      {status === 'ready' && list.length === 0 && <p className="ll-muted">{t('create.make.empty')}</p>}
      {list.length > 0 && (
        <ul className="ll-list create-places">
          {list.map(({ key, value: w }) => (
            <ListRow
              key={key} icon={ICONS[w.kind]} start={w.preview ? <img src={w.preview} alt="" width={64} height={48} className="create-make__preview" /> : undefined}
              title={w.title || w.text?.trim().split('\n')[0]?.slice(0, 80) || t(`create.make.untitled.${w.kind}`)}
              detail={[t(`create.make.kind.${w.kind}`), w.seconds ? clock(w.seconds) : undefined, formatDate(w.updatedAt)].filter(Boolean).join(', ')}
              to={`/create/make/${w.kind}/${key}`}
            />
          ))}
        </ul>
      )}
      <Banner>{t('create.make.honest')}</Banner>
    </div>
  );
}
