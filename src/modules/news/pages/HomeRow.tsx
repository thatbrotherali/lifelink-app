import { Newspaper } from 'lucide-react';
import { ListRow } from '@/ui';
import { useNews } from '../stories';

/** The newest headline. One, and no more: Home is not a feed. */
export default function HomeRow() {
  const state = useNews();
  const story = state.status === 'ready' ? state.news.stories[0] : undefined;
  return story ? <ListRow icon={Newspaper} tint="news" title={story.title} detail={story.source} to={`/news/story/${story.id}`} /> : null;
}
