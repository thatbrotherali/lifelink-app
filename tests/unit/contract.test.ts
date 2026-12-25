/** Rules every module must keep. A failure here names the file and what to change. */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { modules } from '@/app/registry';
import { hasString } from '@/core/i18n';
import { en } from '@/core/i18n/en';
import { homeStrings } from '@/app/home/data';
import { appStrings } from '@/app/strings';

const src = resolve(__dirname, '../../src');
const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  .map((f) => ({ path: f.replaceAll('\\', '/'), code: readFileSync(join(src, f), 'utf8') }));
const allKeys = [
  ...Object.keys(en),
  ...[appStrings, homeStrings, ...modules.map((m) => m.strings)].flatMap((s) => Object.keys(s.en)),
];

describe('module contract', () => {
  it('has unique ids and orders, and folder names that match', () => {
    expect(new Set(modules.map((m) => m.id)).size).toBe(modules.length);
    expect(new Set(modules.map((m) => m.order)).size).toBe(modules.length);
    const folders = readdirSync(join(src, 'modules'));
    expect(modules.map((m) => m.id).sort()).toEqual(folders.sort());
  });

  it.each(modules.map((m) => [m.id, m] as const))('%s has its text, a front page, and pages that load', async (_id, m) => {
    expect(hasString(m.nameKey)).toBe(true);
    expect(hasString(m.descriptionKey)).toBe(true);
    expect(m.routes.some((r) => r.path === '')).toBe(true);
    for (const r of m.routes) expect(typeof (await r.load()).default).toBe('function');
  });

  it('has no missing text', () => {
    const missing: string[] = [];
    for (const { path, code } of files) {
      for (const [, key] of code.matchAll(/\bt\(\s*'([^']+)'/g)) if (!hasString(key!)) missing.push(`${path}: ${key}`);
      // t(`area.${x}.title`): at least one key must fit the pattern.
      for (const [, template] of code.matchAll(/\bt\(\s*`([^`]+)`/g)) {
        const pattern = new RegExp(`^${template!.split(/\$\{[^}]+\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
        if (!allKeys.some((k) => pattern.test(k))) missing.push(`${path}: ${template}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has no hard-coded interface text', () => {
    const found: string[] = [];
    for (const { path, code } of files.filter((f) => f.path.endsWith('.tsx'))) {
      code.split('\n').forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
        const text = /(?:<\/?[a-zA-Z][^<>]*[^=]>|^\s*)([A-Z][a-z]+(?: [a-z]+)*[^<>{}()=;:'"`,]*)<\//.exec(line)?.[1];
        const attribute = /\b(?:aria-label|title|label|placeholder|alt|hint|detail|intro)="([^"]*[a-z][^"]*)"/.exec(line)?.[1];
        if (text ?? attribute) found.push(`${path}:${i + 1}: ${text ?? attribute}`);
      });
    }
    expect(found).toEqual([]);
  });

  it('keeps modules independent of each other and of the shell', () => {
    const wrong: string[] = [];
    for (const { path, code } of files) {
      const owner = /^modules\/([^/]+)\//.exec(path)?.[1];
      for (const [, target] of code.matchAll(/(?:from|import\()\s*'([^']+)'/g)) {
        const full = target!.startsWith('.')
          ? relative(src, resolve(join(src, path), '..', target!)).replaceAll('\\', '/')
          : target!.replace(/^@\//, '');
        if (owner) {
          const other = /^modules\/([^/]+)/.exec(full)?.[1];
          if ((other && other !== owner) || full.startsWith('app/')) wrong.push(`${path} imports ${target}`);
          if (/^core\/./.test(full)) wrong.push(`${path}: import from '@/core', not '${target}'`);
        } else if (/^(core|platform|ui)\//.test(path) && /^(app|modules)\//.test(full)) {
          wrong.push(`${path} imports ${target}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('puts no web address in the code that could be fetched at run time', () => {
    const found = files.filter((f) => /['"`]https?:\/\//.test(f.code)).map((f) => f.path);
    expect(found).toEqual([]);
  });
});
