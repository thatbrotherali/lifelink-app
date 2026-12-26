/** Appearance and lock settings. Kept in localStorage so they apply before the first paint. */
export interface Settings {
  theme: 'system' | 'light' | 'dark';
  /** Percent of the browser's own text size. */
  textSize: 100 | 115 | 130 | 150 | 200;
  motion: 'system' | 'reduced';
  /** Minutes without activity before the vault locks. */
  lockAfter: 1 | 5 | 15 | 60;
  language: string;
  /** "simple": Home is a few large buttons. */
  home: 'circle' | 'simple';
}

export const LOCAL_PREFIX = 'lifelink:';
const KEY = `${LOCAL_PREFIX}settings`;
export const TEXT_SIZES = [100, 115, 130, 150, 200] as const;
export const LOCK_TIMES = [1, 5, 15, 60] as const;
const defaults: Settings = {
  theme: 'system',
  textSize: 100,
  motion: 'system',
  lockAfter: 5,
  language: 'en',
  home: 'circle',
};

function read(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system',
      textSize: TEXT_SIZES.find((x) => x === s.textSize) ?? defaults.textSize,
      motion: s.motion === 'reduced' ? 'reduced' : 'system',
      lockAfter: LOCK_TIMES.find((x) => x === s.lockAfter) ?? defaults.lockAfter,
      language: typeof s.language === 'string' ? s.language : defaults.language,
      home: s.home === 'simple' ? 'simple' : 'circle',
    };
  } catch {
    return defaults;
  }
}

let current = read();
const listeners = new Set<() => void>();

export const settings = {
  get: (): Settings => current,
  set(patch: Partial<Settings>): void {
    current = { ...current, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // Storage full or blocked: the change still applies until the app closes.
    }
    for (const l of [...listeners]) l();
  },
  /** Reads again from disk (another tab changed it, or tests). */
  reload(): void {
    current = read();
    for (const l of [...listeners]) l();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue !== null) settings.reload();
  });
}
