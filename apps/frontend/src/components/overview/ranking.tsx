'use client';

import { FC, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { formatMetric } from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import { Channel } from '@gitroom/frontend/components/overview/market';

interface RankedVideo {
  id: string;
  title: string;
  image: string;
  url: string;
  publishDate: string;
  views: number;
  likes?: number;
  comments?: number;
  gained?: number;
  since?: string;
  identifier: string;
}

const useVideos = (channels: Channel[]) => {
  const fetch = useFetch();
  const readable = channels.filter((channel) => !channel.refreshNeeded);
  const key = readable.map((channel) => channel.id).join('-');
  const load = useCallback(async () => {
    const lists = await Promise.all(
      readable.map(async (channel) => {
        try {
          const { videos } = await (
            await fetch(`/analytics/${channel.id}/videos`)
          ).json();
          return ((videos || []) as RankedVideo[]).map((video) => ({
            ...video,
            identifier: channel.identifier,
          }));
        } catch (err) {
          return [];
        }
      })
    );
    return lists.flat();
  }, [key]);
  return useSWR(key ? `ranked-videos-${key}` : null, load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
};

const views = (value: number) => formatMetric(value, {});

const Gained: FC<{ video: RankedVideo }> = ({ video }) => {
  const t = useT();
  if (video.gained === undefined) {
    return (
      <span
        className="text-textItemBlur"
        title={t('ranking_no_gain', 'Known from tomorrow on')}
      >
        –
      </span>
    );
  }
  return (
    <span
      title={t('ranking_since', 'Since {{date}}', {
        date: dayjs(video.since).format('DD/MM'),
        interpolation: { escapeValue: false },
      })}
      className={clsx(
        'font-[700] tabular-nums whitespace-nowrap',
        video.gained ? 'text-[#32d583]' : 'text-[#f5c542]'
      )}
    >
      <span className="text-[0.75em]" aria-hidden="true">
        {video.gained ? '▲' : '■'}
      </span>{' '}
      {video.gained ? '+' : ''}
      {views(video.gained)}
    </span>
  );
};

const Poster: FC<{ video: RankedVideo; className?: string }> = ({
  video,
  className,
}) => {
  const [broken, setBroken] = useState(false);
  return (
    <span
      className={clsx(
        'block overflow-hidden bg-newBgLineColor shrink-0',
        className
      )}
    >
      {!!video.image && !broken && (
        <img
          src={video.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="w-full h-full object-cover"
        />
      )}
    </span>
  );
};

// The videos of every channel against each other: the first three as posters,
// the next ones as a list
export const VideoRanking: FC<{ channels: Channel[] }> = ({ channels }) => {
  const t = useT();
  const [by, setBy] = useState<'gained' | 'views'>('gained');
  const { data, isLoading } = useVideos(channels);

  const videos = useMemo(
    () =>
      orderBy(
        data || [],
        by === 'gained'
          ? [(video) => video.gained ?? -1, 'views']
          : ['views', 'gained'],
        ['desc', 'desc']
      ).slice(0, 9),
    [data, by]
  );

  if (!isLoading && !videos.length) {
    return null;
  }
  const title = (video: RankedVideo) =>
    video.title.trim() || t('ranking_untitled', 'No title');

  return (
    <section className="tt-rise min-w-0 rounded-[18px] bg-newBgColorInner border border-newTableBorder overflow-hidden">
      <div className="flex items-center gap-[12px] flex-wrap min-h-[54px] px-[18px] py-[9px] border-b border-newTableBorder">
        <h2 className="flex-1 text-[16px] font-[700] whitespace-nowrap">
          {t('ranking_title', 'Top videos')}
        </h2>
        <div className="flex p-[3px] border border-newTableBorder rounded-[12px] text-[13px] font-[600]">
          {(['gained', 'views'] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={value === by}
              onClick={() => setBy(value)}
              className={clsx(
                'h-[30px] px-[12px] rounded-[9px] transition-colors',
                value === by
                  ? 'bg-boxFocused text-textItemFocused'
                  : 'text-textItemBlur hover:text-newTextColor'
              )}
            >
              {value === 'gained'
                ? t('ranking_rising', 'Rising')
                : t('ranking_total', 'Most viewed')}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="m-[18px] h-[300px] rounded-[14px] bg-newBgLineColor animate-pulse" />
      ) : (
        <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] mobile:grid-cols-[minmax(0,1fr)] gap-[18px] p-[18px]">
          <ol className="grid grid-cols-3 gap-[12px] items-start mobile:flex mobile:overflow-x-auto mobile:snap-x mobile:-mx-[18px] mobile:px-[18px] mobile:scroll-px-[18px] tt-no-scrollbar">
            {videos.slice(0, 3).map((video, index) => (
              <li
                key={video.identifier + video.id}
                className="min-w-0 mobile:w-[56%] mobile:shrink-0 mobile:snap-start"
              >
                <a
                  href={video.url || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={title(video)}
                  className="tt-card group relative block rounded-[16px] overflow-hidden border border-newTableBorder"
                >
                  <Poster video={video} className="w-full aspect-[3/4.4]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#04061a] via-[#04061a99] via-35% to-transparent" />
                  <span
                    aria-hidden="true"
                    className="tt-display absolute top-[4px] start-[12px] text-[56px] leading-[62px] font-[700] text-white [text-shadow:0_4px_22px_#000]"
                  >
                    {index + 1}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 p-[12px] text-white">
                    <PlatformIcon
                      identifier={video.identifier}
                      size={22}
                      iconClassName="rounded-[6px]"
                      className="w-fit"
                    />
                    <span className="mt-[6px] text-[13px] leading-[18px] font-[600] line-clamp-2">
                      {title(video)}
                    </span>
                    <span className="mt-[4px] flex items-baseline justify-between gap-x-[8px] flex-wrap text-[13px]">
                      <span className="text-[18px] font-[700] tabular-nums">
                        {views(video.views)}
                      </span>
                      <Gained video={video} />
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
          {videos.length > 3 && (
            <ol start={4} className="flex flex-col min-w-0">
              {videos.slice(3).map((video, index) => (
                <li
                  key={video.identifier + video.id}
                  className="border-b border-newTableBorder last:border-b-0"
                >
                  <a
                    href={video.url || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-[12px] py-[8px] px-[8px] -mx-[8px] rounded-[10px] min-w-0 hover:bg-boxHover"
                  >
                    <span className="w-[18px] shrink-0 text-[15px] font-[700] text-textItemBlur text-center">
                      {index + 4}
                    </span>
                    <Poster
                      video={video}
                      className="w-[34px] h-[44px] rounded-[7px]"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] font-[600] truncate">
                        {title(video)}
                      </span>
                      <span className="flex items-center gap-[7px] text-[12px] text-textItemBlur">
                        <PlatformIcon
                          identifier={video.identifier}
                          size={16}
                          iconClassName="rounded-[4px]"
                        />
                        {dayjs(video.publishDate).format('DD/MM/YYYY')}
                      </span>
                    </span>
                    <span className="shrink-0 text-end text-[13px]">
                      <span className="block text-[15px] font-[700] tabular-nums">
                        {views(video.views)}
                      </span>
                      <Gained video={video} />
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
};
