import { getLanguage } from '@/core/i18n';
import { settings } from '@/core/settings';

/** Applies theme, text size, motion, language and direction to the page, and keeps them applied. */
export function startAppearance(): void {
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    const s = settings.get();
    const root = document.documentElement;
    const theme = s.theme === 'system' ? (dark.matches ? 'dark' : 'light') : s.theme;
    root.dataset.theme = theme;
    root.dataset.motion = s.motion;
    root.style.fontSize = s.textSize === 100 ? '' : `${s.textSize}%`;
    const language = getLanguage();
    root.lang = language.code;
    root.dir = language.dir;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#1e272e' : '#0e2a44');
  };
  apply();
  settings.subscribe(apply);
  dark.addEventListener('change', apply);
}
