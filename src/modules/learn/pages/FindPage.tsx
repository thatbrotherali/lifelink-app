import { SearchX, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useT } from '@/core';
import { Banner, Button, Checkbox, EmptyState, PageHeader, Select, TextField } from '@/ui';
import { listCatalogue } from '../adapters';
import { useLoaded } from '../parts/hooks';
import { ItemList } from '../parts/Items';
import { search } from '../search';
import { TOPICS, type TopicId } from '../types';
import '../learn.css';

/** The need and filters are in the address, so Back returns to the same list. Typed words are not. */
export default function FindPage() {
  const t = useT();
  const { state } = useLocation() as { state: { text?: string } | null };
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(state?.text ?? '');
  const items = useLoaded(listCatalogue);
  // Held here as well, because the address changes a moment later and a tick must show at once.
  const [chosen, setChosen] = useState({
    topic: TOPICS.find((x) => x === params.get('need')),
    offline: params.has('offline'),
    noSignIn: params.has('open'),
  });
  const { topic, offline, noSignIn } = chosen;
  const [open, setOpen] = useState(offline || noSignIn);
  const set = (change: Partial<typeof chosen>) => {
    const next = { ...chosen, ...change };
    setChosen(next);
    const address = new URLSearchParams();
    if (next.topic) address.set('need', next.topic);
    if (next.offline) address.set('offline', '1');
    if (next.noSignIn) address.set('open', '1');
    setParams(address, { replace: true, state: { text } });
  };
  const found = useMemo(
    () => items && search(items, { text, topic, offline, noSignIn }, (x) => t(`learn.topic.${x}`)),
    [items, text, topic, offline, noSignIn, t],
  );
  const note: Partial<Record<TopicId, string>> = { health: t('learn.topic.health.note'), services: t('learn.topic.services.note') };
  // Kept with this place in the history when the member leaves the field, for the way back.
  const keepText = () => setParams(params, { replace: true, state: { text } });
  return (
    <>
      <PageHeader title={topic ? t(`learn.topic.${topic}`) : t('learn.find')} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-find">
        <form role="search" className="learn-find__filters" onSubmit={(e) => e.preventDefault()}>
          <TextField type="search" label={t('learn.search')} value={text} onChange={(e) => setText(e.target.value)} onBlur={keepText} />
          <div className="learn-find__more">
            {/* Only on narrow pages, where the filters would push the results off the screen. */}
            <Button variant="quiet" icon={SlidersHorizontal} aria-expanded={open} aria-controls="learn-filters" onClick={() => setOpen(!open)}>
              {t('learn.find.filters')}
            </Button>
            <div id="learn-filters" hidden={!open}>
              <Select
                label={t('learn.find.topic')}
                value={topic ?? ''}
                onChange={(e) => set({ topic: TOPICS.find((x) => x === e.target.value) })}
                options={[{ value: '', label: t('learn.find.allTopics') }, ...TOPICS.map((x) => ({ value: x, label: t(`learn.topic.${x}`) }))]}
              />
              <div>
                <Checkbox label={t('learn.find.noSignIn')} checked={noSignIn} onChange={(on) => set({ noSignIn: on })} />
                <Checkbox label={t('learn.find.offline')} checked={offline} onChange={(on) => set({ offline: on })} />
              </div>
            </div>
          </div>
        </form>
        <div className="learn-find__results">
          <p role="status" className="ll-muted">{found && t('learn.find.results', { count: found.length })}</p>
          {topic && note[topic] && <Banner>{note[topic]}</Banner>}
          {found && found.length > 0 && <ItemList items={found} />}
          {found?.length === 0 && (
            <EmptyState
              icon={SearchX}
              title={t('learn.find.none')}
              action={<Button onClick={() => { setText(''); set({ topic: undefined, offline: false, noSignIn: false }); }}>{t('learn.find.clear')}</Button>}
            >
              <p>{t('learn.find.noneDetail')}</p>
            </EmptyState>
          )}
        </div>
      </div>
    </>
  );
}
