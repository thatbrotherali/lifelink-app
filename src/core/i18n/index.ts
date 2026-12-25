import { settings } from '../settings';
import { en } from './en';

export type Strings = Record<string, string>;
/** English is required; other languages may be partial and fall back to English. */
export type StringTable = { en: Strings } & Record<string, Strings>;
export type Params = Record<string, string | number>;
export type Translate = (key: string, params?: Params) => string;

/** Languages the member can choose. Add an entry here when a translation is complete. */
export const LANGUAGES: { code: string; name: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', name: 'English', dir: 'ltr' },
];

const tables: Record<string, Strings> = { en: { ...en } };
let onMissing: (key: string) => void = (key) => {
  if (import.meta.env.DEV) console.error(`Missing text for "${key}"`);
};

/** Adds a module's strings. Every key must start with "<moduleId>." */
export function registerStrings(moduleId: string, strings: StringTable): void {
  for (const [language, table] of Object.entries(strings)) {
    const target = (tables[language] ??= {});
    for (const [key, text] of Object.entries(table)) {
      if (!key.startsWith(`${moduleId}.`))
        throw new Error(`Text key "${key}" must start with "${moduleId}."`);
      target[key] = text;
    }
  }
}

export function hasString(key: string): boolean {
  return key in tables.en! || `${key}.other` in tables.en!;
}

export function getLanguage(): (typeof LANGUAGES)[number] {
  return LANGUAGES.find((l) => l.code === settings.get().language) ?? LANGUAGES[0]!;
}

/**
 * Looks up text. `{name}` is replaced from params. When params has `count` and the table has
 * "<key>.one" / "<key>.other", the right plural form for the language is used.
 */
export const t: Translate = (key, params) => {
  const language = getLanguage().code;
  const find = (k: string) => tables[language]?.[k] ?? tables.en![k];
  let text: string | undefined;
  if (typeof params?.count === 'number') {
    const form = new Intl.PluralRules(language).select(params.count);
    text = find(`${key}.${form}`) ?? find(`${key}.other`);
  }
  text ??= find(key);
  if (text === undefined) {
    onMissing(key);
    return key;
  }
  return params
    ? text.replace(/\{(\w+)\}/g, (whole, name: string) => {
        const value = params[name];
        return value === undefined ? whole : typeof value === 'number' ? formatNumber(value) : value;
      })
    : text;
};

export const formatNumber = (n: number, options?: Intl.NumberFormatOptions): string =>
  new Intl.NumberFormat(regionalLocale(), options).format(n);

export const formatDate = (
  d: Date | string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string => new Intl.DateTimeFormat(regionalLocale(), options).format(new Date(d));

/** The member's own regional variant (en-GB, en-US) when it matches the chosen language. */
function regionalLocale(): string {
  const { code } = getLanguage();
  return navigator.languages?.find((l) => l === code || l.startsWith(`${code}-`)) ?? code;
}

/** Tests make a missing key fail instead of only reporting it. */
export function setMissingKeyHandler(handler: (key: string) => void): void {
  onMissing = handler;
}
