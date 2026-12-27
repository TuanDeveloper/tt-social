import dayjs from 'dayjs';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { isUSCitizen } from '@gitroom/frontend/components/launches/helpers/isuscitizen.utils';

export type TimelineView = 'week' | 'month' | 'list';

// What was written once and goes out together: one card, a line per channel
export interface PostCard {
  key: string;
  date: dayjs.Dayjs;
  posts: any[];
}

export const viewRange = (view: 'week' | 'month', day: string) => {
  const unit = view === 'week' ? 'isoWeek' : 'month';
  return {
    startDate: newDayjs(day).startOf(unit).format('YYYY-MM-DD'),
    endDate: newDayjs(day).endOf(unit).format('YYYY-MM-DD'),
  };
};

export const timeText = (date: dayjs.Dayjs) =>
  date.format(isUSCitizen() ? 'hh:mm A' : 'HH:mm');

export const capitalizeFirst = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const toCards = (posts: any[]): PostCard[] => {
  const cards = new Map<string, PostCard>();
  for (const post of posts) {
    const date = fromUtc(post.publishDate);
    // every channel has its own group, the batch links them
    const key = `${post.batchId || post.group}-${date.valueOf()}`;
    const card = cards.get(key);
    if (card) {
      card.posts.push(post);
    } else {
      cards.set(key, { key, date, posts: [post] });
    }
  }
  for (const card of cards.values()) {
    card.posts.sort((a, b) =>
      (a.integration?.providerIdentifier || '').localeCompare(
        b.integration?.providerIdentifier || ''
      )
    );
  }
  return [...cards.values()].sort(
    (a, b) => a.date.valueOf() - b.date.valueOf()
  );
};

export type CardState = 'error' | 'draft' | 'published' | 'sending' | 'queue';

export const postState = (post: any): CardState => {
  switch (post.state) {
    case 'ERROR':
      return 'error';
    case 'DRAFT':
      return 'draft';
    case 'PUBLISHED':
      return 'published';
    default:
      return fromUtc(post.publishDate).valueOf() < Date.now()
        ? 'sending'
        : 'queue';
  }
};

// The state of the whole card: what needs a look comes first
export const cardState = (card: PostCard): CardState => {
  const states = card.posts.map(postState);
  return (
    (['error', 'sending', 'queue', 'draft'] as CardState[]).find((state) =>
      states.includes(state)
    ) || 'published'
  );
};

// Only what has not gone out yet can move. A repeating post is moved from its
// editor, its date is the one of the whole series.
export const canMove = (card: PostCard) =>
  card.posts.every(
    (post) =>
      !post.intervalInDays && ['queue', 'draft'].includes(postState(post))
  );

export const firstMedia = (
  posts: any[]
): { path: string; thumbnail?: string } | undefined => {
  for (const post of posts) {
    try {
      const list =
        typeof post.image === 'string' ? JSON.parse(post.image) : post.image;
      if (list?.[0]?.path) {
        return list[0];
      }
    } catch {
      // a post without readable media shows its text only
    }
  }
};

// The post's text without the editor's markup, its lines a space apart
export const plainText = (content: string) =>
  (
    new DOMParser().parseFromString(
      (content || '').replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, ' '),
      'text/html'
    ).body.textContent || ''
  )
    .replace(/\s+/g, ' ')
    .trim();

export const isVideo = (path: string) => /\.(mp4|mov|webm)(\?|$)/i.test(path);
