import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useT } from '@/core';
import { Banner, ButtonLink, PageHeader } from '@/ui';
import { cleanStored, hasContent } from '../import/clean';
import { books, pageKey, pages, pictures, type Book, type Page } from '../library';
import { useLoaded } from '../parts/hooks';
import { LeaveDialog } from '../parts/LeaveDialog';
import { openPage, progress } from '../progress';
import type { ItemRef } from '../types';
import { FileMissing } from './FilePage';
import '../learn.css';

export default function ReaderPage() {
  const params = useParams();
  const id = params.file ?? '';
  const n = Number(params.page) - 1;
  const load = useCallback(async () => {
    const [book, page, mine] = await Promise.all([
      books.get(id),
      pages.get(pageKey(id, Math.max(0, n || 0))),
      progress.get(`imported:${id}`),
    ]);
    return { book, page, block: mine?.page === n ? (mine.block ?? 0) : 0 };
  }, [id, n]);
  const loaded = useLoaded(load);
  if (!loaded) return null;
  if (!loaded.book?.ready || !loaded.book.pages[n]) return <FileMissing />;
  return <Reader id={id} n={n} book={loaded.book} page={loaded.page} startAt={loaded.block} />;
}

const BLOCKS = 'h2, h3, h4, h5, h6, p, li, dt, dd, pre, tr, figure, img, blockquote';

function Reader({ id, n, book, page, startAt }: { id: string; n: number; book: Book; page?: Page; startAt: number }) {
  const t = useT();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const ref: ItemRef = `imported:${id}`;
  const content = useRef<HTMLDivElement>(null);
  // Cleaned when it was saved, and cleaned again each time it is shown.
  const html = useMemo(() => ({ __html: cleanStored(page?.html ?? '') }), [page]);
  const total = book.pages.length;
  const at = search.get('at');
  const go = search.get('go');
  const link = go !== null ? page?.links[Number(go)] : undefined;

  usePictures(content, id, html);
  useReadingPlace(content, startAt, at, (block) => openPage(ref, book.title, n, total, block).catch(() => undefined));

  const title = book.pages[n]!.title || t('learn.file.untitled', { number: n + 1 });
  return (
    <article className="learn-reader">
      <PageHeader title={title} intro={t('learn.reader.page', { page: n + 1, total })} back={{ to: `/learn/file/${id}`, label: book.title }} />
      {!page && <Banner tone="warn">{t('learn.reader.unreadable')}</Banner>}
      {page && !hasContent(html.__html) && <p className="ll-muted">{t('learn.reader.empty')}</p>}
      {/* Safe: see import/clean.ts for what is allowed through. */}
      <div ref={content} className="learn-doc" lang={/^[a-z]{2,3}(-[a-z\d]+)*$/i.test(book.language ?? '') ? book.language : undefined} dangerouslySetInnerHTML={html} />
      <div className="learn-lesson__nav">
        {n > 0 && <ButtonLink to={`/learn/file/${id}/${n}`}>{t('learn.reader.previous')}</ButtonLink>}
        {n + 1 < total ? (
          <ButtonLink variant="primary" to={`/learn/file/${id}/${n + 2}`}>{t('learn.reader.next')}</ButtonLink>
        ) : (
          <ButtonLink to={`/learn/file/${id}`}>{t('learn.reader.contents')}</ButtonLink>
        )}
      </div>
      {link && <LeaveDialog url={link} onClose={() => void navigate(`/learn/file/${id}/${n + 1}`, { replace: true })} />}
    </article>
  );
}

/** Fills in pictures from the device. An <img> has no address until then, so nothing can be fetched. */
function usePictures(content: React.RefObject<HTMLDivElement | null>, id: string, html: unknown) {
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
  }, [content, id, html]);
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
