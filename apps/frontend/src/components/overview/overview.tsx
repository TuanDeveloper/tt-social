'use client';

import { FC, ReactNode, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import dayjs from 'dayjs';
import Link from 'next/link';
import { orderBy } from 'lodash';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { expandPosts } from '@gitroom/helpers/utils/posts.list.minify';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { plainText } from '@gitroom/frontend/components/launches/timeline/timeline.utils';
import {
  formatMetric,
  isSeries,
  metricTotal,
  useMetricLabel,
} from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import { useMembers } from '@gitroom/frontend/components/settings/members.component';
import { EarningRoad } from '@gitroom/frontend/components/overview/earning';
import { VideoRanking } from '@gitroom/frontend/components/overview/ranking';
import {
  ChangeText,
  Channel,
  Clock,
  MarketChart,
  PriceBoard,
  TickerTape,
  useChannelMetrics,
  WatchRow,
} from '@gitroom/frontend/components/overview/market';

interface OverviewPost {
  id: string;
  content: string;
  publishDate: string;
  releaseURL?: string;
  releaseId?: string;
  state: 'QUEUE' | 'PUBLISHED' | 'ERROR' | 'DRAFT';
  group: string;
  batchId?: string;
  integration: { id: string; providerIdentifier: string; name: string };
}

const DAYS = [7, 30, 90];

const useOverviewPosts = () => {
  const fetch = useFetch();
  // the last days for what went wrong, the next ones for what is coming
  const from = newDayjs().startOf('day').subtract(3, 'day').utc().format();
  const to = newDayjs().endOf('day').add(30, 'day').utc().format();
  const load = useCallback(async () => {
    const params = new URLSearchParams({ startDate: from, endDate: to });
    const response = await fetch(`/posts?${params.toString()}`);
    if (!response.ok) {
      throw new Error('posts');
    }
    return (expandPosts(await response.json()).posts || []) as OverviewPost[];
  }, [from, to]);

  return useSWR(`overview-posts-${from}`, load, {
    refreshInterval: 60000,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
  });
};

const Panel: FC<{ title: string; children: ReactNode; count?: number }> = ({
  title,
  children,
  count,
}) => (
  <section className="tt-rise flex flex-col min-w-0 rounded-[18px] bg-newBgColorInner border border-newTableBorder overflow-hidden">
    <h2 className="flex items-center gap-[8px] h-[46px] px-[16px] border-b border-newTableBorder text-[14px] font-[700]">
      {title}
      {!!count && (
        <span className="min-w-[22px] h-[22px] px-[6px] rounded-full bg-[#ff5a2e] text-[#1a0703] text-[12px] font-[700] flex items-center justify-center">
          {count}
        </span>
      )}
    </h2>
    <div className="flex flex-col gap-[6px] p-[16px]">{children}</div>
  </section>
);

const Loading: FC<{ className: string }> = ({ className }) => (
  <div
    className={clsx('rounded-[10px] bg-newBgLineColor animate-pulse', className)}
  />
);

// The chosen channel: its number, its line and all its metrics
const Board: FC<{ channel: Channel; days: number }> = ({ channel, days }) => {
  const t = useT();
  const metricLabel = useMetricLabel();
  const { metrics, isLoading, period } = useChannelMetrics(channel, days);
  const [picked, setPicked] = useState<string>();
  const main =
    metrics.find((metric) => metric.label === picked && isSeries(metric)) ||
    metrics.find((metric) => isSeries(metric)) ||
    metrics[0];

  return (
    <section className="tt-rise min-w-0 rounded-[18px] bg-newBgColorInner border border-newTableBorder overflow-hidden">
      <div className="flex flex-col gap-[14px] p-[20px] mobile:p-[16px]">
        <div className="flex items-center gap-[12px] min-w-0">
          <PlatformIcon
            identifier={channel.identifier}
            size={26}
            className="shrink-0"
            iconClassName="rounded-[7px]"
          />
          <h2 className="text-[17px] font-[700] truncate">{channel.name}</h2>
          <div className="flex-1" />
          <Link
            href={`/analytics?channel=${channel.id}`}
            className="shrink-0 h-[34px] px-[14px] flex items-center rounded-[10px] border border-newTableBorder text-[13px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
          >
            {t('market_details', 'Details')}
          </Link>
        </div>
        {isLoading ? (
          <Loading className="h-[420px]" />
        ) : !main ? (
          <div className="min-h-[220px] flex flex-col justify-center gap-[4px]">
            <div className="text-[17px] font-[700]">
              {t('overview_no_numbers', 'No numbers yet')}
            </div>
            <div className="text-[14px] text-textItemBlur">
              {channel.refreshNeeded
                ? t('overview_reconnect', 'Reconnect {{name}}', {
                    name: channel.name,
                    interpolation: { escapeValue: false },
                  })
                : t(
                    'overview_no_numbers_note',
                    'The platform sent nothing for this period.'
                  )}
            </div>
          </div>
        ) : (
          <>
            <div>
              <div className="text-[13px] text-textItemBlur">
                {metricLabel(main.label)} ·{' '}
                {isSeries(main)
                  ? t('overview_days', '{{count}} days', { count: period })
                  : t('analytics_as_of_today', 'As of today')}
              </div>
              <div className="flex items-baseline flex-wrap gap-x-[16px]">
                <span
                  className="tt-display text-[54px] leading-[62px] mobile:text-[42px] mobile:leading-[50px] font-[700] tabular-nums"
                  title={formatMetric(metricTotal(main), main, false)}
                >
                  {formatMetric(metricTotal(main), main)}
                </span>
                {isSeries(main) && (
                  <span className="flex items-baseline gap-[8px] text-[16px]">
                    <ChangeText metric={main} />
                    <span className="text-[13px] text-textItemBlur">
                      {t('market_last_day', 'on {{date}}', {
                        date: dayjs(
                          main.data[main.data.length - 1].date
                        ).format('DD/MM'),
                        interpolation: { escapeValue: false },
                      })}
                    </span>
                  </span>
                )}
              </div>
            </div>
            {isSeries(main) ? (
              <MarketChart metric={main} />
            ) : (
              <div className="text-[14px] leading-[21px] text-textItemBlur max-w-[560px]">
                {t(
                  'market_totals_only',
                  "This platform only sends today's totals, so there is no line to draw."
                )}
              </div>
            )}
          </>
        )}
      </div>
      {!!metrics.length && (
        <div className="border-t border-newTableBorder">
          <PriceBoard
            metrics={metrics}
            selected={main && isSeries(main) ? main.label : undefined}
            onSelect={setPicked}
          />
        </div>
      )}
    </section>
  );
};

const Todo: FC<{
  channels: Channel[];
  posts?: OverviewPost[];
  failed: boolean;
}> = ({ channels, posts, failed }) => {
  const t = useT();
  const { data: members } = useMembers();
  const items = useMemo(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const waiting = (members?.members || []).filter(
      (member) => member.access === 'pending'
    );
    return [
      ...(waiting.length
        ? [
            {
              id: 'members',
              identifier: '',
              href: '/settings?tab=members',
              title: t('overview_members', '{{count}} people want to join', {
                count: waiting.length,
              }),
              note: waiting.map((member) => member.email).join(', '),
            },
          ]
        : []),
      ...channels
        .filter((channel) => channel.refreshNeeded)
        .map((channel) => ({
          id: `reconnect-${channel.id}`,
          identifier: channel.identifier,
          title: t('overview_reconnect', 'Reconnect {{name}}', {
            name: channel.name,
            interpolation: { escapeValue: false },
          }),
          note: t(
            'overview_reconnect_note',
            'The sign-in expired, posts to this channel will fail.'
          ),
        })),
      ...channels
        .filter((channel) => channel.inBetweenSteps && !channel.refreshNeeded)
        .map((channel) => ({
          id: `finish-${channel.id}`,
          identifier: channel.identifier,
          title: t('overview_finish_channel', 'Finish connecting {{name}}', {
            name: channel.name,
            interpolation: { escapeValue: false },
          }),
          note: t(
            'overview_finish_channel_note',
            'Choose the page or account to post to.'
          ),
        })),
      // a video sent to the TikTok inbox has no post of its own yet, and
      // TikTok drops it after a day. It never tells if it was posted since.
      ...(posts || [])
        .filter(
          (post) =>
            post.state === 'PUBLISHED' &&
            post.integration?.providerIdentifier === 'tiktok' &&
            post.releaseId === 'missing' &&
            fromUtc(post.publishDate).valueOf() > dayAgo
        )
        .map((post) => ({
          id: post.id,
          identifier: 'tiktok',
          title: t(
            'overview_tiktok_inbox',
            'Post the video in the TikTok app'
          ),
          note: t(
            'overview_tiktok_inbox_note',
            'It is in your TikTok inbox, finish it within 24 hours. Skip this if you already did.'
          ),
        })),
      ...(posts || [])
        .filter((post) => post.state === 'ERROR')
        .map((post) => ({
          id: post.id,
          identifier: post.integration?.providerIdentifier,
          title: t('overview_failed', 'A post to {{name}} failed', {
            name: post.integration?.name,
            interpolation: { escapeValue: false },
          }),
          note: `${fromUtc(post.publishDate).format('HH:mm DD/MM')} · ${
            plainText(post.content) || t('overview_no_text', 'No text')
          }`,
        })),
    ];
  }, [channels, posts, members, t]);

  return (
    <Panel title={t('overview_todo', 'To do')} count={items.length}>
      {!posts && !failed ? (
        <Loading className="h-[56px]" />
      ) : (
        <>
          {items.map((item) => (
            <Link
              key={item.id}
              href={'href' in item ? item.href : '/launches'}
              className="flex items-start gap-[12px] p-[8px] -mx-[8px] min-w-0 rounded-[10px] hover:bg-boxHover"
            >
              {item.identifier ? (
                <PlatformIcon
                  identifier={item.identifier}
                  size={22}
                  className="mt-[2px] shrink-0"
                  iconClassName="rounded-[6px]"
                />
              ) : (
                <span className="mt-[2px] shrink-0 w-[22px] h-[22px] rounded-[6px] bg-btnPrimary text-white flex items-center justify-center">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21c.4-4.3 3.9-7 8.5-7s8.1 2.7 8.5 7h-17Z" />
                  </svg>
                </span>
              )}
              <div className="min-w-0">
                <div className="text-[14px] font-[600]">{item.title}</div>
                <div className="text-[13px] text-textItemBlur line-clamp-2">
                  {item.note}
                </div>
              </div>
            </Link>
          ))}
          {failed ? (
            <LoadFailed />
          ) : (
            !items.length && (
              <div className="text-[14px] text-textItemBlur">
                {t('overview_todo_empty', 'Nothing to do, all good.')}
              </div>
            )
          )}
        </>
      )}
    </Panel>
  );
};

const LoadFailed: FC = () => {
  const t = useT();
  return (
    <div className="text-[14px] text-textItemBlur">
      {t(
        'overview_load_failed',
        "Couldn't load, reload the page to try again."
      )}
    </div>
  );
};

const Upcoming: FC<{ posts?: OverviewPost[]; failed: boolean }> = ({
  posts,
  failed,
}) => {
  const t = useT();

  // a post to several channels is one row
  const rows = useMemo(() => {
    const byGroup = new Map<string, OverviewPost[]>();
    for (const post of posts || []) {
      if (
        post.state !== 'QUEUE' ||
        fromUtc(post.publishDate).valueOf() < Date.now()
      ) {
        continue;
      }
      const key = `${post.batchId || post.group}-${post.publishDate}`;
      byGroup.set(key, [...(byGroup.get(key) || []), post]);
    }
    return orderBy(
      [...byGroup.entries()].map(([key, list]) => ({ key, list })),
      (row) => fromUtc(row.list[0].publishDate).valueOf()
    ).slice(0, 6);
  }, [posts]);

  const day = (date: string) => {
    const value = fromUtc(date).format('YYYY-MM-DD');
    if (value === newDayjs().format('YYYY-MM-DD')) {
      return t('today', 'Today');
    }
    if (value === newDayjs().add(1, 'day').format('YYYY-MM-DD')) {
      return t('tomorrow', 'Tomorrow');
    }
    return fromUtc(date).format('DD/MM');
  };

  return (
    <Panel title={t('overview_upcoming', 'Coming up')}>
      {failed && !posts ? (
        <LoadFailed />
      ) : !posts ? (
        <Loading className="h-[56px]" />
      ) : !rows.length ? (
        <div className="text-[14px] text-textItemBlur">
          {t(
            'overview_upcoming_empty',
            'Nothing scheduled for the next 30 days.'
          )}
        </div>
      ) : (
        rows.map(({ key, list }) => (
          <Link
            key={key}
            href="/launches"
            className="flex items-center gap-[12px] p-[8px] -mx-[8px] min-w-0 rounded-[10px] hover:bg-boxHover"
          >
            <div className="w-[72px] shrink-0">
              <div className="text-[15px] font-[600] tabular-nums">
                {fromUtc(list[0].publishDate).format('HH:mm')}
              </div>
              <div className="text-[12px] text-textItemBlur">
                {day(list[0].publishDate)}
              </div>
            </div>
            <div className="flex-1 min-w-0 text-[14px] truncate">
              {plainText(list[0].content) || t('overview_no_text', 'No text')}
            </div>
            <div className="flex items-center gap-[6px] shrink-0">
              {list.map((post) => (
                <PlatformIcon
                  key={post.id}
                  identifier={post.integration?.providerIdentifier}
                  size={20}
                  iconClassName="rounded-[5px]"
                />
              ))}
            </div>
          </Link>
        ))
      )}
      <Link
        href="/launches"
        className="mt-[4px] self-start text-[14px] font-[600] text-textItemFocused hover:underline"
      >
        {t('overview_open_calendar', 'Open the calendar')}
      </Link>
    </Panel>
  );
};

// The home page, laid out like a trading screen: the numbers running by, the
// chosen channel in the middle, the other channels and what is next aside
export const Overview: FC = () => {
  const t = useT();
  const [days, setDays] = useState(7);
  const [picked, setPicked] = useState<string>();
  const { data, isLoading } = useIntegrationList();
  const { data: posts, error } = useOverviewPosts();

  const channels = useMemo(
    () =>
      orderBy(
        ((data || []) as Channel[]).filter(
          (channel) => channel.type === 'social' && !channel.disabled
        ),
        ['identifier', 'name']
      ),
    [data]
  );
  const channel =
    channels.find((item) => item.id === picked) || channels[0];

  return (
    <div className="flex-1 min-w-0 px-[20px] pb-[20px] mobile:px-[8px]">
      <div className="flex flex-col gap-[14px] max-w-[1480px] mx-auto">
        <div className="flex items-center gap-x-[24px] gap-y-[10px] flex-wrap">
          <h2 className="tt-wipe text-[28px] leading-[36px] mobile:text-[24px] font-[700]">
            {t('market_title', 'Channel board')}
          </h2>
          <Clock />
          <div className="flex-1" />
          <div className="flex p-[3px] border border-newTableBorder bg-newBgColorInner rounded-[12px] text-[13px] font-[600]">
            {DAYS.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={value === days}
                onClick={() => setDays(value)}
                className={clsx(
                  'h-[32px] px-[14px] rounded-[9px] transition-colors',
                  value === days
                    ? 'bg-boxFocused text-textItemFocused'
                    : 'text-textItemBlur hover:text-newTextColor'
                )}
              >
                {t('overview_days', '{{count}} days', { count: value })}
              </button>
            ))}
          </div>
        </div>
        {!!channels.length && <TickerTape channels={channels} days={days} />}
        {channels
          .filter((item) => item.identifier === 'youtube')
          .map((item) => (
            <EarningRoad key={item.id} channel={item} />
          ))}
        <div className="grid grid-cols-[minmax(0,1fr)_372px] tablet:grid-cols-[minmax(0,1fr)_320px] mobile:!grid-cols-[minmax(0,1fr)] gap-[14px] items-start">
          {isLoading && !channels.length ? (
            <Loading className="h-[560px]" />
          ) : !channel ? (
            <div className="flex flex-col items-start gap-[12px] p-[24px] rounded-[18px] bg-newBgColorInner border border-newTableBorder">
              <div className="text-[15px]">
                {t(
                  'overview_no_channels',
                  'Connect your first channel to see its numbers here.'
                )}
              </div>
              <Link
                href="/launches"
                className="flex items-center h-[40px] px-[16px] rounded-[10px] bg-btnPrimary text-white text-[14px] font-[600]"
              >
                {t('overview_connect', 'Connect a channel')}
              </Link>
            </div>
          ) : (
            <Board key={channel.id} channel={channel} days={days} />
          )}
          <div className="flex flex-col gap-[14px] min-w-0">
            {!!channels.length && (
              <section className="tt-rise rounded-[18px] bg-newBgColorInner border border-newTableBorder overflow-hidden mobile:order-first">
                <h2 className="flex items-center h-[46px] px-[16px] border-b border-newTableBorder text-[14px] font-[700]">
                  <span className="flex-1">
                    {t('market_watchlist', 'Channels')}
                  </span>
                  <span className="text-[12px] font-[500] text-textItemBlur">
                    {t('metric_views', 'Views')} · {t('market_change', '± day')}
                  </span>
                </h2>
                <div className="flex flex-col divide-y divide-newTableBorder">
                  {channels.map((item) => (
                    <WatchRow
                      key={item.id}
                      channel={item}
                      days={days}
                      selected={item.id === channel?.id}
                      onSelect={() => setPicked(item.id)}
                    />
                  ))}
                </div>
              </section>
            )}
            <Todo channels={channels} posts={posts} failed={!!error} />
            <Upcoming posts={posts} failed={!!error} />
          </div>
        </div>
        {!!channels.length && <VideoRanking channels={channels} />}
      </div>
    </div>
  );
};
