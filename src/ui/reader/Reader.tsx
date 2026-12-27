import { useLayoutEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useT } from '@/core';
import { Banner, ButtonLink, PageHeader } from '../components';
import { LeaveDialog } from '../LeaveDialog';
import { Listen } from '../Listen';
import { cleanStored, hasContent } from './clean';
import { pageKey, type Book, type Library, type Page } from './library';
import './reader.css';

const BLOCKS = 'h2, h3, h4, h5, h6, p, li, dt, dd, pre, tr, figure, img, blockquote';

/** One page of a member's own book. `n` counts from 0. `onPlace` is told which paragraph is at the top. */
export function Reader({
  library, id, n, book, page, startAt, onPlace,
}: {
  library: Library;
  id: string;
  n: number;
  book: Book;
  page?: Page;
  startAt: number;
  onPlace: (block: number) => Promise<unknown>;
}) {
  const t = useT();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const content = useRef<HTMLDivElement>(null);
  // Cleaned when it was saved, and cleaned again each time it is shown.
  const html = useMemo(() => ({ __html: cleanStored(page?.html ?? '') }), [page]);
  const total = book.pages.length;
  const at = search.get('at');
  const go = search.get('go');
  const link = go !== null ? page?.links[Number(go)] : undefined;
  const home = `${library.base}/${id}`;

  usePictures(content, library, id, html);
  useReadingPlace(content, startAt, at, onPlace);

  const title = book.pages[n]!.title || t('reader.untitled', { number: n + 1 });
  return (
    <article className="ll-reader">
      <PageHeader title={title} intro={t('reader.page', { page: n + 1, total })} back={{ to: home, label: book.title }} />
      {/* The voice is English. A book in another language would only be noise. */}
      {page && /^en\b/i.test(book.language ?? 'en') && <div className="ll-reader__listen"><Listen key={n} /></div>}
      {!page && <Banner tone="warn">{t('reader.unreadable')}</Banner>}
      {page && !hasContent(html.__html) && <p className="ll-muted">{t('reader.empty')}</p>}
      {/* Safe: see clean.ts for what is allowed through. */}
      <div ref={content} className="ll-doc" lang={/^[a-z]{2,3}(-[a-z\d]+)*$/i.test(book.language ?? '') ? book.language : undefined} dangerouslySetInnerHTML={html} />
      <div className="ll-reader__nav">
        {n > 0 && <ButtonLink to={`${home}/${n}`}>{t('reader.previous')}</ButtonLink>}
        {n + 1 < total ? (
          <ButtonLink variant="primary" to={`${home}/${n + 2}`}>{t('reader.next')}</ButtonLink>
        ) : (
          <ButtonLink to={home}>{t('reader.contents')}</ButtonLink>
        )}
      </div>
      {link && <LeaveDialog url={link} onClose={() => void navigate(`${home}/${n + 1}`, { replace: true })} />}
    </article>
  );
}

/** Fills in pictures from the device. An <img> has no address until then, so nothing can be fetched. */
function usePictures(content: React.RefObject<HTMLDivElement | null>, { pictures }: Library, id: string, html: unknown) {
  useLayoutEffect(() => {
    let current = true;
    const urls: string[] = [];
    for (const img of content.current?.querySelectorAll<HTMLImageElement>('img[data-picture]') ?? []) {
      void pictures.get(pageKey(id, Number(img.dataset.picture))).then((blob) => {
        if (!blob || !current) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        img.src = url;
      }).catch(() => undefined);
    }
    // Wide tables and code scroll by themselves, and then the keyboard must be able to reach them.
    for (const e of content.current?.querySelectorAll<HTMLElement>('table, pre') ?? [])
      if (e.scrollWidth > e.clientWidth) e.tabIndex = 0;
    return () => {
      current = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [content, pictures, id, html]);
}

/** Remembers the paragraph at the top of the screen, which still fits after the text size changes. */
function useReadingPlace(
  content: React.RefObject<HTMLDivElement | null>,
  startAt: number,
  anchor: string | null,
  save: (block: number) => Promise<unknown>,
) {
  const latest = useRef(save);
  latest.current = save;
  useLayoutEffect(() => {
    const area = content.current;
    if (!area) return;
    const blocks = () => [...area.querySelectorAll<HTMLElement>(BLOCKS)];
    const target = anchor ? area.querySelector<HTMLElement>(`[id="${CSS.escape(anchor)}"]`) : startAt > 0 ? blocks()[startAt] : undefined;
    const show = () => {
      if (!target) return;
      target.scrollIntoView({ block: 'start' });
      // The screen reader starts from the same place as the eyes.
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };
    // After the shell has moved to the top of a new page.
    const frame = requestAnimationFrame(show);
    void latest.current(target ? Math.max(0, blocks().indexOf(target)) : 0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const top = blocks().findIndex((b) => b.getBoundingClientRect().bottom > 80);
        void latest.current(window.scrollY < 40 ? 0 : Math.max(0, top));
      }, 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [content, anchor, startAt]);
}
