import { Download, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, Card, Checkbox, PageHeader, SegmentedControl, TextArea, TextField, useToast } from '@/ui';
import { draft, interestText, KINDS, WAYS, type Interest } from '../interest';
import '../market.css';

const EMPTY: Interest = { kind: 'business', name: '', ways: [], offer: '', contact: '' };

export default function JoinPage() {
  const t = useT();
  const toast = useToast();
  const [form, setForm] = useState<Interest>(EMPTY);
  const [errors, setErrors] = useState<{ name?: string; ways?: string }>({});
  useEffect(() => void draft.get('mine').then((saved) => saved && setForm(saved), () => undefined), []);
  const change = (part: Partial<Interest>) => setForm({ ...form, ...part });
  const finish = async (how: 'share' | 'save') => {
    const found = { name: form.name.trim() ? undefined : t('market.join.nameError'), ways: form.ways.length ? undefined : t('market.join.waysError') };
    setErrors(found);
    if (found.name || found.ways) return;
    const text = interestText(t, form);
    try {
      await draft.put('mine', form);
    } catch {
      toast(t('market.join.notKept'));
    }
    if (how === 'save') return platform.files.save('civic-credits-interest.txt', new Blob([text], { type: 'text/plain' }));
    const outcome = await platform.share.share({ title: t('market.join.fileTitle'), text });
    if (outcome === 'copied' || outcome === 'failed') toast(t(`market.join.${outcome}`));
  };
  return (
    <div className="market">
      <PageHeader title={t('market.join')} intro={t('market.join.intro')} back={{ to: '/market', label: t('market.name') }} />
      <Card className="ll-measure">
        <div className="ll-stack">
          <SegmentedControl label={t('market.join.kind')} value={form.kind} onChange={(kind) => change({ kind })} options={KINDS.map((value) => ({ value, label: t(`market.join.kind.${value}`) }))} />
          <TextField label={t('market.join.name')} value={form.name} maxLength={120} error={errors.name} onChange={(e) => change({ name: e.target.value })} />
          <fieldset className="market-ways">
            <legend>{t('market.join.ways')}</legend>
            {WAYS.map((w) => (
              <Checkbox key={w} label={t(`market.join.way.${w}`)} checked={form.ways.includes(w)} onChange={(on) => change({ ways: on ? [...form.ways, w] : form.ways.filter((x) => x !== w) })} />
            ))}
          </fieldset>
          {errors.ways && <Banner tone="danger" live>{errors.ways}</Banner>}
          {form.ways.some((w) => w === 'sponsor' || w === 'donate') && <Banner title={t('market.join.money')}>{t('market.join.moneyBody')}</Banner>}
          <TextArea label={t('market.join.offer')} hint={t('market.join.offerHint')} optional value={form.offer} maxLength={1000} onChange={(e) => change({ offer: e.target.value })} />
          <TextField label={t('market.join.contact')} optional value={form.contact} maxLength={200} onChange={(e) => change({ contact: e.target.value })} />
          <Banner>{t('market.join.nothingSent')}</Banner>
          <div className="ll-row">
            <Button variant="primary" icon={Share2} onClick={() => void finish('share')}>{t('market.join.share')}</Button>
            <Button icon={Download} onClick={() => void finish('save')}>{t('market.join.save')}</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
