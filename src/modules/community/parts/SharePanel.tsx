import { CalendarPlus, Copy, FileDown, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useProfile, useT } from '@/core';
import { platform } from '@/platform';
import { Button, Card, Checkbox, useToast } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import { calendarFile } from '../calendar';
import { fitsQr, itemCode, itemFile } from '../exchange';
import { isOwn, type Item } from '../items';
import { inWords } from '../words';

const fileName = (title: string) => title.replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'lifelink';

/** Every way an item can leave this device. Each one is something the member does by hand. */
export function SharePanel({ id, item }: { id: string; item: Item }) {
  const t = useT();
  const toast = useToast();
  const profile = useProfile();
  const [named, setNamed] = useState(true);
  const own = isOwn(item);
  const from = own ? (named ? (profile?.name ?? '') : '') : item.from!;
  const { content } = item;
  const code = itemCode({ id, from, content });
  const shareText = async () => {
    const outcome = await platform.share.share({ title: content.title, text: inWords(t, content, from) });
    if (outcome === 'copied') toast(t('community.share.copied'));
    if (outcome === 'failed') toast(t('community.share.failed'));
  };
  const save = (name: string, text: string, type: string) => platform.files.save(name, new Blob([text], { type }));
  return (
    <>
      {content.kind === 'event' && (
        <Card title={t('community.calendar.title')}>
          <div className="ll-stack-s">
            <p>{t('community.calendar.detail')}</p>
            <div>
              <Button icon={CalendarPlus} onClick={() => save(`${fileName(content.title)}.ics`, calendarFile(id, content, own ? undefined : t(from ? 'community.words.from' : 'community.words.fromUnknown', { name: from })), 'text/calendar')}>
                {t('community.calendar.save')}
              </Button>
            </div>
          </div>
        </Card>
      )}
      <Card title={t('community.share.title')}>
        <div className="ll-stack">
          {own && <Checkbox label={t('community.share.name', { name: profile?.name ?? '' })} checked={named} onChange={setNamed} />}
          <div className="ll-row"><Button icon={Share2} onClick={() => void shareText()}>{t('community.share.text')}</Button></div>
          {own && (
            <div className="ll-stack-s community-share__code">
              <h3>{t('community.share.toLifeLink')}</h3>
              <p>{t('community.share.toLifeLinkDetail')}</p>
              {fitsQr(code) ? <QrCode className="community-qr" text={code} label={t('community.share.qr', { title: content.title })} /> : <p className="ll-muted">{t('community.share.tooLong')}</p>}
              <div className="ll-row">
                <Button icon={FileDown} onClick={() => save(`${fileName(content.title)}.lifelink.json`, itemFile({ id, from, content }), 'application/json')}>{t('community.share.file')}</Button>
                <Button variant="quiet" icon={Copy} onClick={() => void platform.share.copy(code).then((ok) => toast(t(ok ? 'community.share.copied' : 'community.share.failed')))}>{t('community.share.code')}</Button>
              </div>
            </div>
          )}
          <p className="ll-muted ll-small">{t('community.share.note')}</p>
        </div>
      </Card>
    </>
  );
}
