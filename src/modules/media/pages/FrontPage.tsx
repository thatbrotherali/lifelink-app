import { Bookmark, HandCoins, Search, Tv } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useStore, useT } from '@/core';
import { Button, Choice, ListRow, PageHeader, TextField } from '@/ui';
import { ShelfRow } from '../parts/ShelfRow';
import { Cover, digits, ICONS, OfflineNote, OpenLibraries, TINTS, useLibraries } from '../parts/bits';
import { places, saved } from '../store';
import { KINDS, pathOf } from '../types';
import '../media.css';

export function SearchBox({ was = '', kind }: { was?: string; kind?: string }) {
  const t = useT();
  const go = useNavigate();
  const [text, setText] = useState(was);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) void go(`/media/search?${new URLSearchParams({ q: text.trim(), ...(kind && { kind }) })}`);
  };
  return (
    <form className="media-search" role="search" onSubmit={submit}>
      <TextField type="search" label={t(kind ? `media.search.${kind}` : 'media.search')} value={text} maxLength={120} enterKeyHint="search" autoComplete="off" onChange={(e) => setText(e.target.value)} />
      <Button type="submit" variant="primary" icon={Search}>{t('media.search.go')}</Button>
    </form>
  );
}

export default function FrontPage() {
  const t = useT();
  const { ready, open, agree } = useLibraries();
  const last = useStore(places).entries.map((e) => e.value).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3);
  const kept = useStore(saved).entries.length;
  return (
    <>
      <PageHeader title={t('media.name')}><SearchBox /></PageHeader>
      <div className="ll-stack media">
        <OfflineNote />
        {last.length > 0 && (
          <section className="ll-stack-s" aria-labelledby="media-on">
            <h2 id="media-on">{t('media.carryOn')}</h2>
            <ul className="ll-list media-list">{last.map((p) => <ListRow key={p.item.source + p.item.id} start={<span className="media-thumb"><Cover item={p.item} /></span>} title={p.item.title} detail={t('media.place', { title: p.title, time: digits(p.seconds) })} to={pathOf(p.item)} />)}</ul>
          </section>
        )}
        <section className="ll-stack-s" aria-labelledby="media-kinds">
          <h2 id="media-kinds">{t('media.kinds')}</h2>
          <ul className="ll-choices media-kinds">{KINDS.map((k) => <Choice key={k} icon={ICONS[k]} tint={TINTS[k]} title={t(`media.kind.${k}`)} to={`/media/${k}`} />)}</ul>
        </section>
        {ready && !open && <OpenLibraries onAgree={agree} />}
        {open && (
          <>
            <ShelfRow kind="film" id="classics" />
            <ShelfRow kind="podcast" id="news" />
            <ShelfRow kind="audiobook" id="loved" />
            <ShelfRow kind="music" id="concerts" />
          </>
        )}
        <ul className="ll-list media-list">
          <ListRow icon={Tv} tint="enjoy-soft" title={t('media.services')} detail={t('media.services.detail')} to="/media/services" />
          <ListRow icon={Bookmark} tint="learn-soft" title={t('media.saved')} detail={kept ? t('media.saved.count', { count: kept }) : t('media.saved.none')} to="/media/saved" />
          <ListRow icon={HandCoins} tint="health-soft" title={t('media.makers')} detail={t('media.makers.detail')} to="/media/makers" />
        </ul>
        <p className="ll-muted ll-measure">{t('media.promise')}</p>
      </div>
    </>
  );
}
