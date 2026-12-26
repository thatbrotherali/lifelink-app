import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { House } from 'lucide-react';
import { ModulePage } from '@/app/ModulePage';
import '@/app/registry';
import type { LifeLinkModule } from '@/core';

afterEach(cleanup);
const moduleWith = (load: LifeLinkModule['routes'][number]['load']): LifeLinkModule => ({
  id: 'x', nameKey: 'learn.name', descriptionKey: 'learn.name', icon: House, order: 1, area: 'home' as const, status: 'ready',
  strings: { en: {} }, routes: [{ path: '', load }],
});
const show = (m: LifeLinkModule) =>
  render(<MemoryRouter><p>shell</p><ModulePage module={m} /></MemoryRouter>);

describe('module error boundary', () => {
  it('contains a page that throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    show(moduleWith(async () => ({ default: () => { throw new Error('boom'); } })));
    expect(await screen.findByText('Learn has stopped working')).toBeTruthy();
    expect(screen.getByText('shell')).toBeTruthy();
    expect(screen.getByText('boom')).toBeTruthy();
  });
  it('recovers when a failed download is tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi.fn<LifeLinkModule['routes'][number]['load']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ default: () => <p>page</p> });
    show(moduleWith(load));
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('page')).toBeTruthy();
  });
});
