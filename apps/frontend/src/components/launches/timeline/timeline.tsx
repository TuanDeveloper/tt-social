'use client';

import { FC, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import dayjs from 'dayjs';
import { useDrop } from 'react-dnd';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { SearchIcon } from '@gitroom/frontend/components/ui/icons';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import {
  Integrations,
  ListStateFilter,
  useCalendar,
  useNow,
} from '@gitroom/frontend/components/launches/calendar.context';
import { useCreatePost } from '@gitroom/frontend/components/launches/new.post';
import { SelectCustomer } from '@gitroom/frontend/components/launches/select.customer';
import { SearchPostsModal } from '@gitroom/frontend/components/launches/search.posts.modal';
import {
  PostCard,
  STATE_COLOR,
  useStateLabel,
} from '@gitroom/frontend/components/launches/timeline/post.card';
import {
  capitalizeFirst,
  CardState,
  cardState,
  PostCard as PostCardData,
  timeText,
  TimelineView,
  toCards,
  viewRange,
} from '@gitroom/frontend/components/launches/timeline/timeline.utils';

const dayKey = (date: dayjs.Dayjs) => date.format('YYYY-MM-DD');

// Moves a card, with every channel of it, to another date
const useMoveCard = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { changeDate, reloadCalendarView } = useCalendar();
  return useCallback(
    async (card: PostCardData, date: dayjs.Dayjs) => {
      if (date.valueOf() === card.date.valueOf()) {
        return;
      }
      if (date.valueOf() < Date.now()) {
        toaster.show(
          t('timeline_past', "A post can't move to a time that has passed"),
          'warning'
        );
        return;
      }
      card.posts.forEach((post) => changeDate(post.id, date));
      const results = await Promise.all(
        card.posts.map((post) =>
          fetch(`/posts/${post.id}/date`, {
            method: 'PUT',
            body: JSON.stringify({
              date: date.utc().format('YYYY-MM-DDTHH:mm:ss'),
              action: 'schedule',
            }),
          })
        )
      );
      reloadCalendarView();
      if (results.every((result) => result.ok)) {
        toaster.show(
          t('timeline_moved', 'Moved to {{date}}', {
            date: `${timeText(date)} ${date.format('DD/MM')}`,
            interpolation: { escapeValue: false },
          }),
          'success'
        );
      } else {
        toaster.show(
          t('timeline_move_failed', "Couldn't move the post, try again"),
          'warning'
        );
      }
    },
    [changeDate, fetch, reloadCalendarView, t, toaster]
  );
};

const Dots: FC<{ cards: PostCardData[] }> = ({ cards }) => (
  <span className="flex items-center justify-center gap-[4px] h-[8px]">
    {cards.slice(0, 4).map((card) => (
      <span
        key={card.key}
        className="w-[7px] h-[7px] rounded-full"
        style={{ background: STATE_COLOR[cardState(card)] }}
      />
    ))}
  </span>
);

// A day of the week strip or of the month. A card dropped on it keeps its hour.
const DayTile: FC<{
  date: dayjs.Dayjs;
  cards: PostCardData[];
  selected: boolean;
  today: boolean;
  outside?: boolean;
  compact?: boolean;
  index: number;
  onSelect: () => void;
}> = ({
  date,
  cards,
  selected,
  today,
  outside,
  compact,
  index,
  onSelect,
}) => {
  const t = useT();
  const move = useMoveCard();
  const past = dayKey(date) < dayKey(newDayjs());
  const [{ over }, drop] = useDrop(
    () => ({
      accept: 'post',
      canDrop: () => !past,
      drop: ({ card }: { card: PostCardData }) => {
        move(card, date.hour(card.date.hour()).minute(card.date.minute()));
      },
      collect: (monitor) => ({ over: monitor.isOver() && monitor.canDrop() }),
    }),
    [date, past, move]
  );

  return (
    <button
      type="button"
      ref={drop as any}
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${date.format('dddd, D MMMM')}, ${t(
        'timeline_posts',
        '{{total}} posts',
        { total: cards.length }
      )}`}
      style={{ '--i': index } as any}
      className={clsx(
        'tt-rise tt-day flex flex-col items-center justify-center min-w-0 border',
        compact
          ? 'gap-[2px] h-[60px] mobile:h-[52px] rounded-[12px]'
          : 'gap-[6px] h-[132px] mobile:h-[92px] mobile:gap-[2px] rounded-[20px] mobile:rounded-[14px]',
        selected
          ? 'tt-day-selected border-textItemFocused'
          : 'bg-newBgColorInner border-newTableBorder',
        today && 'tt-run',
        over && 'ring-2 ring-textItemFocused',
        !selected && (outside || past) && 'opacity-75'
      )}
    >
      {!compact && (
        <span
          className={clsx(
            'text-[14px] mobile:text-[12px] font-[600]',
            selected ? 'text-textItemFocused' : 'text-textItemBlur'
          )}
        >
          <span className="mobile:hidden">
            {capitalizeFirst(date.format('dddd'))}
          </span>
          <span className="hidden mobile:inline">
            {capitalizeFirst(date.format('dd'))}
          </span>
        </span>
      )}
      <span
        className={clsx(
          'tt-display font-[700] tabular-nums',
          compact
            ? 'text-[16px] leading-[22px]'
            : 'text-[38px] leading-[44px] mobile:text-[22px] mobile:leading-[28px]'
        )}
      >
        {date.format('D')}
      </span>
      <Dots cards={cards} />
    </button>
  );
};

// A posting time of the channels nobody took yet
const FreeSlot: FC<{
  date: dayjs.Dayjs;
  channels: Integrations[];
  onCreate: () => void;
}> = ({ date, channels, onCreate }) => {
  const t = useT();
  const move = useMoveCard();
  const [{ over }, drop] = useDrop(
    () => ({
      accept: 'post',
      drop: ({ card }: { card: PostCardData }) => {
        move(card, date);
      },
      collect: (monitor) => ({ over: monitor.isOver() }),
    }),
    [date, move]
  );
  return (
    <button
      type="button"
      ref={drop as any}
      onClick={onCreate}
      className={clsx(
        'tt-slot group w-full flex items-center gap-[14px] min-h-[56px] px-[18px] rounded-[16px] border border-dashed text-start',
        over
          ? 'border-textItemFocused bg-boxFocused'
          : 'border-newTableBorder hover:border-textItemFocused'
      )}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="shrink-0 text-textItemFocused"
      >
        <path
          d="M12 5V19M5 12H19"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex-1 text-[14px] text-textItemBlur group-hover:text-newTextColor transition-colors">
        {t('timeline_free_slot', 'Free, create a post for this time')}
      </span>
      <span className="flex items-center gap-[8px]">
        {channels.map((channel) => (
          <PlatformIcon
            key={channel.id}
            identifier={channel.identifier}
            size={20}
            iconClassName="rounded-[6px]"
          />
        ))}
      </span>
    </button>
  );
};

// A point of the glowing line, its time and what happens then
const Moment: FC<{
  time: string;
  color?: string;
  filled?: boolean;
  index: number;
  children?: ReactNode;
}> = ({ time, color, filled, index, children }) => (
  <li
    className="tt-rise relative grid grid-cols-[64px_24px_minmax(0,1fr)] mobile:grid-cols-[16px_minmax(0,1fr)] gap-x-[16px] mobile:gap-x-[12px]"
    style={{ '--i': index } as any}
  >
    <span className="mobile:col-start-2 mobile:row-start-1 tt-display text-[17px] leading-[24px] font-[700] tabular-nums text-end mobile:text-start pt-[16px] mobile:pt-0 mobile:pb-[8px]">
      {time}
    </span>
    <span className="flex justify-center pt-[17px] mobile:pt-[2px] mobile:row-start-1 mobile:col-start-1">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        className="relative shrink-0 mobile:w-[16px]"
        style={{
          color: color || 'var(--new-table-border)',
          filter: filled ? `drop-shadow(0 0 7px ${color})` : undefined,
        }}
        aria-hidden="true"
      >
        <path
          d="M12 2L20.7 7V17L12 22L3.3 17V7L12 2Z"
          fill={filled ? 'currentColor' : 'var(--new-bgColor)'}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </span>
    <div className="min-w-0 mobile:col-start-2">{children}</div>
  </li>
);

const Skeleton: FC = () => (
  <div className="flex flex-col gap-[16px]">
    {[0, 1].map((row) => (
      <div
        key={row}
        className="h-[168px] rounded-[20px] bg-newBgColorInner border border-newTableBorder animate-pulse"
      />
    ))}
  </div>
);

// Everything of one day, in order: posts, free posting times and now
const DayTimeline: FC<{ day: string; cards: PostCardData[] }> = ({
  day,
  cards,
}) => {
  const t = useT();
  const now = useNow();
  const label = useStateLabel();
  const createPost = useCreatePost();
  const { integrations, selectedChannels, signature, loading, customer } =
    useCalendar();
  const date = useMemo(() => newDayjs(day), [day]);
  const today = day === dayKey(now);
  const past = day < dayKey(now);

  const channels = useMemo(
    () =>
      integrations.filter(
        (channel) =>
          !channel.disabled &&
          (!customer || channel.customer?.id === customer) &&
          (!selectedChannels || selectedChannels.includes(channel.id))
      ),
    [integrations, customer, selectedChannels]
  );

  const create = useCallback(
    (at: dayjs.Dayjs) => () =>
      createPost({
        date: at,
        channels: selectedChannels || undefined,
        signature: signature?.id ? signature.content : undefined,
      }),
    [createPost, selectedChannels, signature]
  );

  const moments = useMemo(() => {
    const taken = new Set(cards.map((card) => timeText(card.date)));
    // posting times are minutes of the UTC day, moved to the user's clock
    const offset = date.hour(12).utcOffset();
    const slots = new Map<number, Integrations[]>();
    if (!past) {
      for (const channel of channels) {
        for (const { time } of channel.time || []) {
          const minute = (((time + offset) % 1440) + 1440) % 1440;
          slots.set(minute, [...(slots.get(minute) || []), channel]);
        }
      }
    }
    return [
      ...cards.map((card) => ({ at: card.date, card, slot: undefined })),
      ...[...slots.entries()]
        .map(([minute, slot]) => ({
          at: date.hour(Math.floor(minute / 60)).minute(minute % 60),
          card: undefined,
          slot,
        }))
        .filter(({ at }) => at.isAfter(now) && !taken.has(timeText(at))),
      ...(today ? [{ at: now, card: undefined, slot: undefined }] : []),
    ].sort((a, b) => a.at.valueOf() - b.at.valueOf());
  }, [cards, channels, date, now, past, today]);

  const counts = useMemo(() => {
    const total = new Map<CardState, number>();
    for (const card of cards) {
      const state = cardState(card);
      total.set(state, (total.get(state) || 0) + 1);
    }
    return [...total.entries()];
  }, [cards]);

  return (
    <section className="flex flex-col gap-[24px] min-w-0">
      <div className="flex items-end justify-between gap-[16px] flex-wrap">
        <div className="flex flex-col gap-[6px]">
          <h2 className="tt-wipe text-[30px] leading-[38px] mobile:text-[23px] mobile:leading-[30px] font-[700]">
            {capitalizeFirst(date.format('dddd, D MMMM'))}
          </h2>
          <div className="flex flex-wrap gap-x-[16px] gap-y-[4px] text-[14px] text-textItemBlur">
            {counts.length
              ? counts.map(([state, total]) => (
                  <span key={state} className="flex items-center gap-[7px]">
                    <span
                      className="w-[7px] h-[7px] rounded-full"
                      style={{ background: STATE_COLOR[state] }}
                    />
                    {total} {label(state).toLowerCase()}
                  </span>
                ))
              : !loading && t('timeline_no_posts', 'No posts on this day')}
          </div>
        </div>
        {!past && (
          <button
            type="button"
            onClick={create(
              today
                ? newDayjs().add(10, 'minute')
                : date.hour(9).minute(0).second(0)
            )}
            className="h-[40px] px-[16px] rounded-[12px] border border-newTableBorder text-[14px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
          >
            {t('timeline_other_time', 'Another time')}
          </button>
        )}
      </div>
      {loading ? (
        <Skeleton />
      ) : (
        !!moments.length && (
          <ol className="tt-line relative flex flex-col gap-[18px]">
            {moments.map(({ at, card, slot }, index) =>
              card ? (
                <Moment
                  key={card.key}
                  index={index}
                  time={timeText(at)}
                  color={STATE_COLOR[cardState(card)]}
                  filled
                >
                  <PostCard card={card} />
                </Moment>
              ) : slot ? (
                <Moment
                  key={`slot-${at.valueOf()}`}
                  index={index}
                  time={timeText(at)}
                >
                  <FreeSlot
                    date={at}
                    channels={slot}
                    onCreate={create(at)}
                  />
                </Moment>
              ) : (
                <Moment
                  key="now"
                  index={index}
                  time={timeText(at)}
                  color="var(--new-btn-primary)"
                  filled
                >
                  <div className="flex items-center gap-[12px] h-[56px] mobile:h-[24px]">
                    <span className="text-[14px] font-[600] text-[color:var(--new-btn-primary)]">
                      {t('timeline_now', 'Now')}
                    </span>
                    <span className="flex-1 h-[1px] bg-gradient-to-r rtl:bg-gradient-to-l from-[color:var(--new-btn-primary)] to-transparent" />
                  </div>
                </Moment>
              )
            )}
          </ol>
        )
      )}
    </section>
  );
};

// The channels, to look at some of them only
const ChannelChips: FC<{
  onReconnect: (channel: Integrations) => void;
  onManage: () => void;
}> = ({ onReconnect, onManage }) => {
  const t = useT();
  const { integrations, customer, selectedChannels, setSelectedChannels } =
    useCalendar();
  const channels = integrations.filter(
    (channel) => !customer || channel.customer?.id === customer
  );

  const toggle = (id: string) => () => {
    const next = !selectedChannels
      ? [id]
      : selectedChannels.includes(id)
      ? selectedChannels.filter((selected) => selected !== id)
      : [...selectedChannels, id];
    setSelectedChannels(
      !next.length || next.length === channels.length ? null : next
    );
  };

  const chip = (selected: boolean) =>
    clsx(
      'flex items-center gap-[10px] h-[44px] px-[14px] rounded-[14px] border text-[14px] font-[600] whitespace-nowrap shrink-0 transition-colors',
      selected
        ? 'border-textItemFocused bg-boxFocused text-newTextColor'
        : 'border-newTableBorder bg-newBgColorInner text-textItemBlur hover:text-newTextColor hover:border-textItemFocused'
    );

  return (
    <div className="flex gap-[10px] mobile:flex-nowrap flex-wrap mobile:overflow-x-auto mobile:-mx-[16px] mobile:px-[16px] tt-no-scrollbar">
      <button
        type="button"
        aria-pressed={!selectedChannels}
        onClick={() => setSelectedChannels(null)}
        className={chip(!selectedChannels)}
      >
        {t('all', 'All')}
      </button>
      {channels.map((channel) => (
        <button
          type="button"
          key={channel.id}
          aria-pressed={!!selectedChannels?.includes(channel.id)}
          onClick={
            channel.refreshNeeded
              ? () => onReconnect(channel)
              : toggle(channel.id)
          }
          className={clsx(
            chip(!!selectedChannels?.includes(channel.id)),
            channel.refreshNeeded && '!border-[#ff5c6c]'
          )}
        >
          <ImageWithFallback
            fallbackSrc="/no-picture.jpg"
            src={channel.picture || '/no-picture.jpg'}
            className="rounded-full"
            alt=""
            width={24}
            height={24}
          />
          {channel.name}
          <PlatformIcon
            identifier={channel.identifier}
            size={18}
            iconClassName="rounded-[5px]"
          />
          {channel.refreshNeeded && (
            <span className="text-[#ff5c6c]">
              {t('timeline_reconnect', 'Reconnect')}
            </span>
          )}
        </button>
      ))}
      <button
        type="button"
        onClick={onManage}
        className={clsx(chip(false), 'border-dashed bg-transparent')}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 5V19M5 12H19"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
        {t('timeline_channels', 'Add and manage channels')}
      </button>
    </div>
  );
};

const Arrow: FC<{ label: string; back?: boolean; onClick: () => void; disabled?: boolean }> =
  ({ label, back, onClick, disabled }) => (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="w-[44px] h-[44px] rounded-[14px] border border-newTableBorder bg-newBgColorInner flex items-center justify-center transition-colors enabled:hover:border-textItemFocused enabled:hover:text-textItemFocused disabled:opacity-40"
    >
      <svg
        width="8"
        height="12"
        viewBox="0 0 8 12"
        fill="none"
        aria-hidden="true"
        className="rtl:rotate-180"
      >
        <path
          d={back ? 'M6.5 11L1.5 6L6.5 1' : 'M1.5 11L6.5 6L1.5 1'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

const Segments = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) => (
  <div className="flex p-[4px] rounded-[14px] border border-newTableBorder bg-newBgColorInner text-[14px] font-[600]">
    {options.map((option) => (
      <button
        type="button"
        key={option.value}
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={clsx(
          'h-[34px] px-[14px] mobile:px-[11px] rounded-[10px] whitespace-nowrap transition-colors',
          option.value === value
            ? 'bg-boxFocused text-textItemFocused'
            : 'text-textItemBlur hover:text-newTextColor'
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const ListTimeline: FC = () => {
  const t = useT();
  const {
    listPosts,
    listState,
    setListState,
    listPage,
    listTotalPages,
    setListPage,
    loading,
  } = useCalendar();
  const days = useMemo(() => {
    const cards = toCards(listPosts);
    // what went out is read from the latest
    if (listState === 'published') {
      cards.reverse();
    }
    const groups = new Map<string, PostCardData[]>();
    for (const card of cards) {
      const key = dayKey(card.date);
      groups.set(key, [...(groups.get(key) || []), card]);
    }
    return [...groups.entries()];
  }, [listPosts, listState]);

  return (
    <div className="flex flex-col gap-[28px]">
      <div className="flex items-center justify-between gap-[12px] flex-wrap">
        <Segments<ListStateFilter>
          value={listState}
          onChange={setListState}
          options={[
            { value: 'all', label: t('timeline_upcoming', 'Upcoming') },
            {
              value: 'scheduled',
              label: t('timeline_scheduled', 'Scheduled'),
            },
            { value: 'draft', label: t('draft', 'Draft') },
            {
              value: 'published',
              label: t('timeline_published', 'Published'),
            },
          ]}
        />
        {listTotalPages > 1 && (
          <div className="flex items-center gap-[10px] text-[14px]">
            <Arrow
              back
              label={t('timeline_previous', 'Previous')}
              disabled={listPage <= 0}
              onClick={() => setListPage(listPage - 1)}
            />
            {t('page', 'Page')} {listPage + 1} {t('of', 'of')} {listTotalPages}
            <Arrow
              label={t('timeline_next', 'Next')}
              disabled={listPage >= listTotalPages - 1}
              onClick={() => setListPage(listPage + 1)}
            />
          </div>
        )}
      </div>
      {loading ? (
        <Skeleton />
      ) : !days.length ? (
        <p className="text-[15px] text-textItemBlur">
          {t('no_posts', 'No posts')}
        </p>
      ) : (
        days.map(([key, cards]) => (
          <section key={key} className="flex flex-col gap-[18px]">
            <h2 className="text-[20px] font-[700]">
              {capitalizeFirst(newDayjs(key).format('dddd, D MMMM YYYY'))}
            </h2>
            <ol className="tt-line relative flex flex-col gap-[18px]">
              {cards.map((card, index) => (
                <Moment
                  key={card.key}
                  index={index}
                  time={timeText(card.date)}
                  color={STATE_COLOR[cardState(card)]}
                  filled
                >
                  <PostCard card={card} />
                </Moment>
              ))}
            </ol>
          </section>
        ))
      )}
    </div>
  );
};

// The calendar page: the days on top, the posts of the chosen one along a line
export const Timeline: FC<{
  onReconnect: (channel: Integrations) => void;
  onManageChannels: () => void;
}> = ({ onReconnect, onManageChannels }) => {
  const t = useT();
  const modal = useModals();
  const calendar = useCalendar();
  const { startDate, endDate, posts, customer, setFilters, integrations } =
    calendar;
  const view = calendar.display as TimelineView;
  const today = dayKey(useNow());
  const [day, setDay] = useState(() =>
    today >= startDate && today <= endDate ? today : startDate
  );

  const show = useCallback(
    (nextView: TimelineView, nextDay: string) => {
      setDay(nextDay);
      const range = viewRange(nextView === 'list' ? 'week' : nextView, nextDay);
      if (
        nextView === view &&
        range.startDate === startDate &&
        range.endDate === endDate
      ) {
        return;
      }
      setFilters({ ...range, display: nextView, customer });
    },
    [view, startDate, endDate, customer, setFilters]
  );

  // back to a day of the range if something else changed the range
  useEffect(() => {
    if (day < startDate || day > endDate) {
      setDay(today >= startDate && today <= endDate ? today : startDate);
    }
  }, [startDate, endDate]);

  const cardsByDay = useMemo(() => {
    const map = new Map<string, PostCardData[]>();
    for (const card of toCards(posts)) {
      const key = dayKey(card.date);
      map.set(key, [...(map.get(key) || []), card]);
    }
    return map;
  }, [posts]);

  const days = useMemo(() => {
    const first = newDayjs(startDate).startOf('isoWeek');
    const last = newDayjs(endDate).endOf('isoWeek');
    const total = last.diff(first, 'day') + 1;
    return Array.from({ length: total }, (_, i) => first.add(i, 'day'));
  }, [startDate, endDate]);

  const step = (amount: number) => () => {
    const unit = view === 'month' ? 'month' : 'week';
    show(view, dayKey(newDayjs(day).add(amount, unit)));
  };

  const openSearch = () =>
    modal.openModal({
      id: 'search-posts',
      title: t('search_posts', 'Search posts'),
      closeOnClickOutside: true,
      closeOnEscape: true,
      withCloseButton: true,
      children: <SearchPostsModal calendar={calendar} />,
      size: '80%',
    });

  const tiles = (compact: boolean) =>
    days.map((date, index) => {
      const key = dayKey(date);
      return (
        <DayTile
          key={key}
          index={compact ? Math.floor(index / 7) : index}
          date={date}
          compact={compact}
          cards={cardsByDay.get(key) || []}
          selected={key === day}
          today={key === today}
          outside={key < startDate || key > endDate}
          onSelect={() => show(view, key)}
        />
      );
    });

  return (
    <div className="tt-hex flex-1 min-w-0 px-[32px] py-[32px] mobile:px-[16px] mobile:py-[20px] text-newTextColor">
      <div className="flex flex-col gap-[28px] mobile:gap-[20px] max-w-[1180px] mx-auto">
        <div className="flex items-center justify-between gap-[16px] flex-wrap">
          <h1 className="tt-wipe text-[36px] leading-[44px] mobile:text-[26px] mobile:leading-[34px] font-[700]">
            {view === 'list'
              ? t('timeline_all_posts', 'All posts')
              : capitalizeFirst(newDayjs(day).format('MMMM, YYYY'))}
          </h1>
          <div className="flex items-center gap-[10px] flex-wrap">
            {view !== 'list' && (
              <>
                <Arrow
                  back
                  label={t('timeline_previous', 'Previous')}
                  onClick={step(-1)}
                />
                <button
                  type="button"
                  onClick={() => show(view, today)}
                  className="h-[44px] px-[16px] rounded-[14px] border border-newTableBorder bg-newBgColorInner text-[14px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
                >
                  {t('today', 'Today')}
                </button>
                <Arrow
                  label={t('timeline_next', 'Next')}
                  onClick={step(1)}
                />
              </>
            )}
            <Segments<TimelineView>
              value={view}
              onChange={(next) => show(next, day)}
              options={[
                { value: 'week', label: t('week', 'Week') },
                { value: 'month', label: t('month', 'Month') },
                { value: 'list', label: t('list', 'List') },
              ]}
            />
            <button
              type="button"
              aria-label={t('search_posts', 'Search posts')}
              data-tooltip-id="tooltip"
              data-tooltip-content={t('search_posts', 'Search posts')}
              onClick={openSearch}
              className="w-[44px] h-[44px] rounded-[14px] border border-newTableBorder bg-newBgColorInner flex items-center justify-center transition-colors hover:border-textItemFocused hover:text-textItemFocused"
            >
              <SearchIcon />
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-[12px]">
          <SelectCustomer
            customer={customer as string}
            onChange={(next: string) =>
              setFilters({ startDate, endDate, display: view, customer: next })
            }
            integrations={integrations}
          />
          <ChannelChips onReconnect={onReconnect} onManage={onManageChannels} />
        </div>
        {view === 'list' ? (
          <ListTimeline />
        ) : view === 'month' ? (
          <div className="grid grid-cols-[440px_minmax(0,1fr)] tablet:grid-cols-[360px_minmax(0,1fr)] mobile:!grid-cols-1 gap-[36px] items-start">
            <div
              key={`days-${startDate}`}
              className="grid grid-cols-7 gap-[8px] mobile:gap-[5px] sticky top-[24px] mobile:static"
            >
              {days.slice(0, 7).map((date) => (
                <span
                  key={date.day()}
                  className="text-center text-[13px] font-[600] text-textItemBlur"
                >
                  {capitalizeFirst(date.format('dd'))}
                </span>
              ))}
              {tiles(true)}
            </div>
            <DayTimeline key={day} day={day} cards={cardsByDay.get(day) || []} />
          </div>
        ) : (
          <>
            <div
              key={`days-${startDate}`}
              className="grid grid-cols-7 gap-[12px] mobile:gap-[5px]"
            >
              {tiles(false)}
            </div>
            <DayTimeline key={day} day={day} cards={cardsByDay.get(day) || []} />
          </>
        )}
      </div>
    </div>
  );
};
