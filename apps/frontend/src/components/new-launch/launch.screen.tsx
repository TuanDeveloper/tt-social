'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { expandPosts } from '@gitroom/helpers/utils/posts.list.minify';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';

export interface LaunchChannel {
  postId: string;
  name: string;
  identifier: string;
}

export interface LaunchMedia {
  path: string;
  thumbnail?: string;
}

type LaunchState = 'sending' | 'live' | 'inbox' | 'failed';

interface LaunchPost {
  id: string;
  state: 'QUEUE' | 'PUBLISHED' | 'ERROR' | 'DRAFT';
  releaseURL?: string;
  releaseId?: string;
  error?: string;
}

const isVideo = (path: string) => /\.(mp4|mov|webm)(\?|$)/i.test(path);

const stateOf = (channel: LaunchChannel, post?: LaunchPost): LaunchState =>
  post?.state === 'ERROR'
    ? 'failed'
    : post?.state !== 'PUBLISHED'
    ? 'sending'
    : // TikTok took the video, but it goes live only from its own app
    channel.identifier === 'tiktok' && post.releaseId === 'missing'
    ? 'inbox'
    : 'live';

// The platform's own words, out of what the background worker saved
const reasonOf = (error?: string) => {
  if (!error) {
    return '';
  }
  try {
    const parsed = JSON.parse(error);
    return String(
      parsed?.cause?.failure?.message || parsed?.message || ''
    ).slice(0, 160);
  } catch (err) {
    return error.slice(0, 160);
  }
};

const useLaunchPosts = (ids: string[], onChange: () => void) => {
  const fetch = useFetch();
  const [done, setDone] = useState(false);
  const load = useCallback(async () => {
    const params = new URLSearchParams({
      startDate: newDayjs().subtract(1, 'day').utc().format(),
      endDate: newDayjs().add(1, 'day').utc().format(),
    });
    const response = await fetch(`/posts?${params.toString()}`);
    if (!response.ok) {
      throw new Error('posts');
    }
    const posts = (expandPosts(await response.json()).posts ||
      []) as LaunchPost[];
    return posts.filter((post) => ids.includes(post.id));
  }, [ids]);

  const { data } = useSWR(`launch-${ids.join('-')}`, load, {
    refreshInterval: done ? 0 : 2500,
    // it keeps up while another tab is open
    refreshWhenHidden: true,
    revalidateOnFocus: !done,
    dedupingInterval: 1000,
  });

  const finished = (data || []).filter(
    (post) => post.state === 'PUBLISHED' || post.state === 'ERROR'
  ).length;
  useEffect(() => {
    if (finished) {
      onChange();
    }
    setDone(finished === ids.length);
  }, [finished, ids.length]);

  return data;
};

const Elapsed: FC<{ running: boolean }> = ({ running }) => {
  const start = useRef(Date.now());
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) {
      return;
    }
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - start.current) / 1000)),
      500
    );
    return () => clearInterval(timer);
  }, [running]);
  return (
    <span className="tabular-nums">
      {String(Math.floor(seconds / 60)).padStart(2, '0')}:
      {String(seconds % 60).padStart(2, '0')}
    </span>
  );
};

const Stage: FC<{ media?: LaunchMedia; text: string; done: boolean }> = ({
  media,
  text,
  done,
}) => (
  <div className="tt-launch-stage relative shrink-0" data-done={done}>
    <div className="relative z-[1] h-full aspect-[9/16] rounded-[24px] overflow-hidden border border-newTableBorder bg-newBgColorInner flex items-center justify-center">
      {!media ? (
        <div className="p-[18px] text-[15px] leading-[23px] line-clamp-[9] whitespace-pre-line text-center">
          {text}
        </div>
      ) : isVideo(media.path) ? (
        <video
          src={media.path}
          poster={media.thumbnail}
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <img src={media.path} alt="" className="w-full h-full object-cover" />
      )}
    </div>
  </div>
);

const Target: FC<{
  channel: LaunchChannel;
  post?: LaunchPost;
}> = ({ channel, post }) => {
  const t = useT();
  const state = stateOf(channel, post);
  const link = /^https?:\/\//.test(post?.releaseURL || '')
    ? post!.releaseURL
    : undefined;
  return (
    <li
      data-state={state}
      className="tt-launch-target flex flex-col items-center gap-[10px] min-w-0 text-center"
    >
      <span className="tt-launch-hex">
        <span>
          <PlatformIcon
            identifier={channel.identifier}
            size={30}
            iconClassName="rounded-[8px]"
          />
        </span>
      </span>
      <div className="w-full min-w-0">
        <div className="text-[15px] font-[700] truncate">{channel.name}</div>
        <div className="tt-launch-state text-[13px] leading-[19px] font-[600]">
          {state === 'sending'
            ? t('launch_sending', 'On its way...')
            : state === 'live'
            ? t('launch_live', 'Live')
            : state === 'inbox'
            ? t('launch_inbox', 'In your TikTok inbox')
            : t('launch_failed', 'Could not post')}
        </div>
        {state === 'inbox' && (
          <div className="text-[12px] leading-[17px] text-textItemBlur">
            {t('launch_inbox_note', 'Open the TikTok app to finish posting.')}
          </div>
        )}
        {state === 'failed' && (
          <div className="text-[12px] leading-[17px] text-textItemBlur break-words">
            {reasonOf(post?.error)}
          </div>
        )}
      </div>
      {state === 'live' && link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="tt-rise h-[34px] px-[14px] flex items-center rounded-[10px] border border-newTableBorder text-[13px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
        >
          {t('launch_open', 'View post')}
        </a>
      )}
    </li>
  );
};

// The lines from the video to the channels, in real pixels: a stretched drawing
// would stretch the light that runs along them too
const Beams: FC<{ states: LaunchState[] }> = ({ states }) => {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!ref.current) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const { width, height } = size;
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="block w-full h-[92px] mobile:h-[64px] overflow-visible"
    >
      {!!width &&
        states.map((state, index) => {
          const from = width / 2;
          const to = ((index + 0.5) / states.length) * width;
          const path = `M${from} 0 C${from} ${height * 0.6} ${to} ${
            height * 0.4
          } ${to} ${height}`;
          return (
            <g key={index} data-state={state}>
              <path d={path} className="tt-beam" />
              <path
                d={path}
                pathLength={1}
                className="tt-beam-light"
                style={{ animationDelay: `${index * 0.28}s` }}
              />
            </g>
          );
        })}
    </svg>
  );
};

// After "post now": the video in the middle and a line of light to every
// channel, that arrives when the platform has it. The posts go out in the
// background, closing this changes nothing.
export const LaunchScreen: FC<{
  channels: LaunchChannel[];
  media?: LaunchMedia;
  text: string;
  onChange: () => void;
  close: () => void;
}> = ({ channels, media, text, onChange, close }) => {
  const t = useT();
  const ids = useMemo(() => channels.map((p) => p.postId), [channels]);
  const posts = useLaunchPosts(ids, onChange);
  const states = channels.map((channel) =>
    stateOf(
      channel,
      posts?.find((post) => post.id === channel.postId)
    )
  );
  const arrived = states.filter((p) => p === 'live' || p === 'inbox').length;
  const failed = states.filter((p) => p === 'failed').length;
  const done = arrived + failed === channels.length;
  // more channels than fit in a row stand without the lines
  const row = channels.length <= 4;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('launch_title', 'Launching')}
      className="tt-hex tt-launch min-h-full w-full flex flex-col items-center justify-center gap-[22px] px-[20px] py-[28px] mobile:px-[12px]"
    >
      <div className="text-center" aria-live="polite">
        <h2 className="tt-display text-[44px] leading-[54px] mobile:text-[30px] mobile:leading-[38px] font-[700]">
          {!done
            ? t('launch_title', 'Launching')
            : !failed
            ? t('launch_done', 'Launched')
            : arrived
            ? t('launch_partly', 'Launched, with a miss')
            : t('launch_none', 'Launch failed')}
        </h2>
        <div className="text-[15px] text-textItemBlur">
          {t('launch_count', '{{done}} of {{total}} channels', {
            done: arrived,
            total: channels.length,
          })}{' '}
          · <Elapsed running={!done} />
        </div>
      </div>

      <div className="w-full max-w-[860px] flex flex-col items-center">
        <Stage media={media} text={text} done={done && !failed} />
        {row ? (
          <Beams states={states} />
        ) : (
          <div className="h-[28px]" />
        )}
        <ul
          className={clsx(
            // room for what each channel answers, so nothing jumps
            'w-full grid gap-y-[24px] min-h-[184px] items-start',
            !row && 'grid-cols-4 mobile:grid-cols-2 gap-x-[12px]'
          )}
          style={
            row
              ? {
                  gridTemplateColumns: `repeat(${channels.length}, minmax(0, 1fr))`,
                }
              : undefined
          }
        >
          {channels.map((channel) => (
            <Target
              key={channel.postId}
              channel={channel}
              post={posts?.find((post) => post.id === channel.postId)}
            />
          ))}
        </ul>
      </div>

      <div className="flex flex-col items-center gap-[8px]">
        <button
          ref={button}
          type="button"
          onClick={close}
          className={clsx(
            'h-[46px] px-[26px] rounded-[14px] text-[15px] font-[700] transition-colors',
            done
              ? 'bg-btnPrimary text-white tt-glow'
              : 'border border-newTableBorder bg-newBgColorInner hover:border-textItemFocused'
          )}
        >
          {done
            ? t('launch_finish', 'Done')
            : t('launch_background', 'Keep going in the background')}
        </button>
        {!done && (
          <div className="text-[13px] text-textItemBlur text-center">
            {t(
              'launch_background_note',
              'You can close this, the video still goes out.'
            )}
          </div>
        )}
      </div>
    </div>
  );
};
