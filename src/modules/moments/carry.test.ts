import { describe, expect, it } from 'vitest';
import { asFile, asLink, openIt } from './carry';
import { plain, readAddress } from './follow';
import type { Copy } from './store';

const copy: Copy = { id: 'a-1', from: 'Zoë', at: '2026-12-01T08:00:00.000Z', kind: 'found', text: 'Look 🎵\nat this', found: { title: 'A song', to: '/media/music/archive/x' } };
const file = (patch: object) => JSON.stringify({ format: 'lifelink-moment', version: 1, is: 'moment', copy: { ...copy, ...patch } });

describe('carrying a Moment', () => {
  it('comes out of a link and a file as it went in', () => {
    const link = asLink({ is: 'moment', copy }, 'https://app.example/#/moments/new');
    expect(link).toMatch(/^https:\/\/app\.example\/#\/moments\/open\?d=[\w-]+$/);
    expect(openIt(link)).toEqual({ ok: true, received: { is: 'moment', copy } });
    expect(openIt(asFile({ is: 'moment', copy }))).toEqual({ ok: true, received: { is: 'moment', copy } });
  });
  it('carries a reply', () => {
    const reply = { id: 'r1', moment: 'a-1', from: 'Ben', at: '2026-12-02T08:00:00.000Z', text: 'Yes' };
    expect(openIt(asLink({ is: 'reply', reply }, 'x'))).toEqual({ ok: true, received: { is: 'reply', reply } });
  });
  it('never carries who else it was for', () => expect(asFile({ is: 'moment', copy })).not.toContain('audience'));
  it.each([
    ['not-one', 'hello there'], ['not-one', '{"a":1}'], ['damaged', asLink({ is: 'moment', copy }, 'x').slice(0, -9)], ['newer', '{"format":"lifelink-moment","version":2}'],
    ['damaged', file({ text: 'x'.repeat(501) })], ['damaged', file({ kind: 'advert' })], ['damaged', file({ photo: { data: 'data:image/svg+xml;base64,AAAA', alt: '' } })],
    ['damaged', file({ photo: { data: 'https://track.example/pixel.png', alt: '' } })], ['too-big', 'x'.repeat(3_000_000)],
  ])('refuses: %s', (why, input) => expect(openIt(input)).toEqual({ ok: false, why }));
  it('drops links that are not https and places that are not in LifeLink', () => {
    const got = openIt(file({ found: { title: 'T', to: '/media/../me/settings', link: 'javascript:alert(1)' } }));
    expect(got.ok && got.received.is === 'moment' && got.received.copy.found).toEqual({ title: 'T' });
  });
  it('does not let a date in the future stay on top', () => {
    const got = openIt(file({ at: '2099-01-01T00:00:00Z' }));
    expect(got.ok && got.received.is === 'moment' && new Date(got.received.copy.at).getTime()).toBeLessThanOrEqual(Date.now());
  });
});
describe('public voices', () => {
  it('reads an address', () => expect(readAddress('@Ann.b@Social.example')).toEqual({ handle: 'Ann.b', server: 'social.example' }));
  it.each(['ann', 'ann@localhost', 'ann@x/y.com'])('refuses %s', (s) => expect(readAddress(s)).toBeUndefined());
  it('keeps only the words of HTML', () => expect(plain('<p>One<br>two</p><script>x()</script><p>three</p>')).not.toContain('<'));
});
