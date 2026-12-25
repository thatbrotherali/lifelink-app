import { Check } from 'lucide-react';
import { useId } from 'react';
import { useT } from '@/core/react';
import { AVATAR_COLOURS, type AvatarColour } from '@/core/session';

export function ColourPicker({ value, onChange }: { value: AvatarColour; onChange: (c: AvatarColour) => void }) {
  const t = useT();
  const name = useId();
  return (
    <fieldset className="ll-colours">
      <legend>{t('colour.label')}</legend>
      <div>
        {AVATAR_COLOURS.map((c) => (
          <label key={c} title={t(`colour.${c}`)}>
            <input type="radio" name={name} checked={c === value} onChange={() => onChange(c)} aria-label={t(`colour.${c}`)} />
            <span style={{ background: `var(--avatar-${c})` }}>{c === value && <Check size={22} aria-hidden />}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
