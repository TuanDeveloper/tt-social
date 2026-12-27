'use client';

import { FC, ReactNode, useRef, useState } from 'react';
import clsx from 'clsx';
import { useDrag } from 'react-dnd';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useMediaDirectory } from '@gitroom/react/helpers/use.media.directory';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { usePostActions } from '@gitroom/frontend/components/launches/calendar';
import { useCalendar } from '@gitroom/frontend/components/launches/calendar.context';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';
import {
  canMove,
  CardState,
  cardState,
  firstMedia,
  isVideo,
  plainText,
  PostCard as PostCardData,
  postState,
} from '@gitroom/frontend/components/launches/timeline/timeline.utils';

export const STATE_COLOR: Record<CardState, string> = {
  queue: 'var(--new-textItemFocused)',
  sending: 'var(--new-btn-primary)',
  published: '#22c98a',
  error: '#ff5c6c',
  draft: 'var(--new-textItemBlur)',
};

export const useStateLabel = () => {
  const t = useT();
  return (state: CardState) =>
    ({
      queue: t('timeline_scheduled', 'Scheduled'),
      sending: t('timeline_sending', 'Publishing'),
      published: t('timeline_published', 'Published'),
      error: t('timeline_failed', 'Failed'),
      draft: t('draft', 'Draft'),
    }[state]);
};

const Icon: FC<{ d: string }> = ({ d }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const Action: FC<{
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}> = ({ label, onClick, danger, children }) => (
  <button
    type="button"
    aria-label={label}
    data-tooltip-id="tooltip"
    data-tooltip-content={label}
    onClick={onClick}
    className={clsx(
      'w-[36px] h-[36px] rounded-[10px] flex items-center justify-center text-textItemBlur transition-colors hover:bg-boxFocused',
      danger ? 'hover:text-[#ff5c6c]' : 'hover:text-textItemFocused'
    )}
  >
    {children}
  </button>
);

// One channel of the card: its state, and the post or its numbers once it is out
const ChannelLine: FC<{
  post: any;
  actions: ReturnType<typeof usePostActions>;
}> = ({ post, actions }) => {
  const t = useT();
  const { disableXAnalytics } = useVariables();
  const { integrations } = useCalendar();
  const reconnectSuggested = useReconnectSuggested('calendar');
  const label = useStateLabel();
  const state = postState(post);
  const channel = integrations.find((p) => p.id === post.integration?.id);
  const canReconnect =
    !!channel && !!suggestedFeatures('calendar', channel).length;
  const out = state === 'published' || state === 'error';
  const identifier = post.integration?.providerIdentifier;
  const inbox =
    identifier === 'tiktok' &&
    state === 'published' &&
    post.releaseId === 'missing';
  const canOpen =
    out && !post.intervalInDays && post.releaseURL?.startsWith('http');
  const canMeasure =
    out && !!post.releaseId && !(identifier === 'x' && disableXAnalytics);

  return (
    <div className="flex flex-col gap-[4px] min-w-0">
      <div className="flex items-center gap-[10px] min-w-0 min-h-[32px]">
        <PlatformIcon
          identifier={identifier}
          size={20}
          className="shrink-0"
          iconClassName="rounded-[6px]"
        />
        <span className="text-[14px] font-[500] truncate">
          {post.integration?.name}
        </span>
        <span
          className="flex items-center gap-[6px] text-[13px] whitespace-nowrap"
          style={{ color: inbox ? STATE_COLOR.sending : STATE_COLOR[state] }}
        >
          <span
            className={clsx(
              'w-[6px] h-[6px] rounded-full bg-current',
              state === 'sending' && 'animate-pulse'
            )}
          />
          {inbox ? t('timeline_on_phone', 'Finish on your phone') : label(state)}
        </span>
        <div className="flex-1" />
        {canMeasure && (
          <Action
            label={t('statistics', 'Statistics')}
            onClick={
              post.releaseId === 'missing'
                ? actions.openMissingRelease(post.id)
                : actions.openStatistics(post.id)
            }
          >
            <Icon d="M5 20V12M12 20V4M19 20V9" />
          </Action>
        )}
        {canOpen && (
          <Action
            label={t('open_post', 'Open post')}
            onClick={actions.openPost(post)}
          >
            <Icon d="M14 4H20V10M20 4L11 13M18 14V20H4V6H10" />
          </Action>
        )}
      </div>
      {state === 'error' && (
        <div className="text-[13px] leading-[19px] text-[#ff5c6c] break-words">
          {post.error ||
            t(
              'timeline_unknown_error',
              'The platform refused this post without saying why.'
            )}
        </div>
      )}
      {!!post.note && (
        <div className="text-[13px] leading-[19px] text-textItemBlur break-words">
          {post.note}{' '}
          {channel && canReconnect && (
            <button
              type="button"
              className="font-[600] text-textItemFocused hover:underline"
              onClick={reconnectSuggested(channel)}
            >
              {t('timeline_reconnect', 'Reconnect')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const PostCard: FC<{ card: PostCardData }> = ({ card }) => {
  const t = useT();
  const mediaDirectory = useMediaDirectory();
  const actions = usePostActions();
  const video = useRef<HTMLVideoElement>(null);
  // the server deletes the video after posting and keeps a cover
  const [removed, setRemoved] = useState(false);
  const [first] = card.posts;
  const media = firstMedia(card.posts);
  const state = cardState(card);
  const movable = canMove(card);
  const tags = [
    ...new Map(
      card.posts.flatMap((post) =>
        (post.tags || []).map((p: any) => [p.tag.name, p.tag])
      )
    ).values(),
  ] as { name: string; color: string }[];

  const [{ dragging }, drag] = useDrag(
    () => ({
      type: 'post',
      item: { card },
      canDrag: movable,
      collect: (monitor) => ({ dragging: monitor.isDragging() }),
    }),
    [card, movable]
  );

  const text = plainText(first.content) || t('no_content', 'no content');

  return (
    <article
      ref={drag as any}
      onMouseEnter={() => video.current?.play().catch(() => {})}
      onMouseLeave={() => video.current?.pause()}
      className={clsx(
        'tt-card flex mobile:flex-col gap-[20px] mobile:gap-[14px] p-[16px] min-w-0 rounded-[20px] bg-newBgColorInner border border-newTableBorder',
        movable && 'cursor-grab',
        dragging && 'opacity-40'
      )}
      style={{ '--tt-state': STATE_COLOR[state] } as any}
    >
      {media && (
        <button
          type="button"
          onClick={actions.editPost(first, false)}
          aria-label={t('timeline_edit', 'Edit')}
          className="relative w-[132px] h-[168px] mobile:w-full mobile:h-[200px] shrink-0 rounded-[14px] overflow-hidden bg-newBgLineColor"
        >
          {isVideo(media.path) && !removed ? (
            <>
              <video
                ref={video}
                // the first frames are often black
                src={`${mediaDirectory.set(media.path)}#t=0.5`}
                poster={
                  media.thumbnail
                    ? mediaDirectory.set(media.thumbnail)
                    : undefined
                }
                muted
                loop
                playsInline
                preload="metadata"
                onError={() => setRemoved(true)}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-[8px] start-[8px] w-[28px] h-[28px] rounded-full bg-black/60 text-white flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 1.5V10.5L10.5 6L3 1.5Z" fill="currentColor" />
                </svg>
              </span>
            </>
          ) : (
            <img
              src={
                removed
                  ? media.thumbnail
                    ? mediaDirectory.set(media.thumbnail)
                    : `${mediaDirectory.set(media.path)}.jpg`
                  : mediaDirectory.set(media.path)
              }
              alt=""
              className="w-full h-full object-cover"
            />
          )}
        </button>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-[12px]">
        <div className="flex items-start gap-[12px] mobile:gap-[8px] mobile:flex-col min-w-0">
          <button
            type="button"
            onClick={actions.editPost(first, false)}
            className="flex-1 mobile:w-full min-w-0 text-start text-[16px] leading-[24px] font-[600] line-clamp-2 break-words hover:text-textItemFocused transition-colors"
          >
            {text}
          </button>
          <div className="flex shrink-0 -mt-[6px] -me-[6px] mobile:mt-0 mobile:-ms-[9px]">
            <Action
              label={t('timeline_edit', 'Edit')}
              onClick={actions.editPost(first, false)}
            >
              <Icon d="M4 20H8L19 9L15 5L4 16V20ZM13 7L17 11" />
            </Action>
            <Action
              label={t('duplicate_post', 'Duplicate Post')}
              onClick={actions.editPost(first, true)}
            >
              <Icon d="M9 9H20V20H9V9ZM15 9V4H4V15H9" />
            </Action>
            <Action
              label={t('preview_post', 'Preview Post')}
              onClick={() =>
                window.open(`/p/${first.id}?share=true`, '_blank')
              }
            >
              <Icon d="M2 12C4.5 7.5 8 5 12 5C16 5 19.5 7.5 22 12C19.5 16.5 16 19 12 19C8 19 4.5 16.5 2 12ZM12 15A3 3 0 1 0 12 9A3 3 0 0 0 12 15Z" />
            </Action>
            <Action
              danger
              label={t('delete_post', 'Delete Post')}
              onClick={actions.deletePost(first, card.posts)}
            >
              <Icon d="M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16" />
            </Action>
          </div>
        </div>
        {(!!tags.length || !!first.intervalInDays) && (
          <div className="flex flex-wrap gap-[6px] text-[12px] font-[500]">
            {tags.map((tag) => (
              <span
                key={tag.name}
                className="flex items-center gap-[6px] h-[24px] px-[10px] rounded-full border border-newTableBorder"
              >
                <span
                  className="w-[8px] h-[8px] rounded-full"
                  style={{ background: tag.color }}
                />
                {tag.name}
              </span>
            ))}
            {!!first.intervalInDays && (
              <span className="flex items-center h-[24px] px-[10px] rounded-full border border-newTableBorder">
                {t('timeline_repeats', 'Every {{days}} days', {
                  days: first.intervalInDays,
                })}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-col gap-[4px] mt-auto pt-[10px] border-t border-newTableBorder">
          {card.posts.map((post) => (
            <ChannelLine key={post.id} post={post} actions={actions} />
          ))}
        </div>
      </div>
    </article>
  );
};
