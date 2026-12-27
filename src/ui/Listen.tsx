import { Square, Volume2 } from 'lucide-react';
import { useT } from '@/core/react';
import { Button } from './components';
import { useDeviceVoice, useReading } from './speech';
import { useToast } from './Toast';

const PARTS = 'h1, h2, h3, h4, p, li, dt, dd, legend, label';
/** The words of a page as someone would read them: in order, without what is hidden, and nothing twice. */
export function readableParts(root: ParentNode): string[] {
  const all = [...root.querySelectorAll<HTMLElement>(PARTS)].filter((e) => !e.closest('[aria-hidden="true"], [hidden], [data-silent], .ll-visually-hidden, nav'));
  const inner = all.filter((e) => !all.some((x) => x !== e && x.contains(e)));
  return inner.flatMap((e) => (e.innerText || e.textContent || '').split(/\n+|(?<=[.!?])\s+/)).map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s));
}

/** Reads the page aloud with a voice on the device. Not shown when the device has none. */
export function Listen({ parts }: { /** What to read. Without it, everything in the main part of the page. */ parts?: () => string[] }) {
  const t = useT();
  const toast = useToast();
  const voice = useDeviceVoice();
  const { reading, read, stop } = useReading(voice);
  if (!voice) return null;
  const go = () => {
    const main = document.querySelector('main .ll-page');
    if (!read(parts?.() ?? (main ? readableParts(main) : []))) toast(t('common.listenBusy'));
  };
  return <Button variant="quiet" className="ll-listen" icon={reading ? Square : Volume2} onClick={reading ? stop : go}>{t(reading ? 'common.listenStop' : 'common.listen')}</Button>;
}
