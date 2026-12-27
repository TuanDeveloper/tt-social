'use client';

import { FC, useCallback, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { Channel } from '@gitroom/frontend/components/overview/market';

interface EarningProgress {
  subscribers: number;
  uploads: number;
  watchHours: number;
  shortsViews: number;
}

interface Goal {
  subscribers: number;
  uploads?: number;
  watchHours: number;
  shortsViews: number;
}

// https://support.google.com/youtube/answer/72851
// https://support.google.com/youtube/answer/13429240
// https://support.google.com/youtube/answer/12843009 (from February 1, 2027)
const HARDER_FROM = '2027-02-01';
const FANS: Goal = {
  subscribers: 500,
  uploads: 3,
  watchHours: 3000,
  shortsViews: 3000000,
};
const ADS: Goal = {
  subscribers: 1000,
  watchHours: 4000,
  shortsViews: 10000000,
};
const ADS_HARDER: Goal = {
  subscribers: 1000,
  watchHours: 8000,
  shortsViews: 20000000,
};

const reached = (now: EarningProgress, goal: Goal) =>
  now.subscribers >= goal.subscribers &&
  now.uploads >= (goal.uploads || 0) &&
  (now.watchHours >= goal.watchHours || now.shortsViews >= goal.shortsViews);

const number = (value: number) =>
  new Intl.NumberFormat('vi-VN').format(Math.floor(value));

const Bar: FC<{ label: string; value: number; goal: number }> = ({
  label,
  value,
  goal,
}) => {
  const share = Math.min(value / goal, 1);
  const full = share === 1;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-[8px] text-[13px]">
        <span className="flex-1 text-textItemBlur">{label}</span>
        <span className="font-[700] tabular-nums whitespace-nowrap">
          <span className={full ? 'text-[#32d583]' : ''}>{number(value)}</span>
          <span className="font-[500] text-textItemBlur"> / {number(goal)}</span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(Math.floor(value), goal)}
        className="mt-[7px] h-[8px] rounded-full bg-newBgLineColor overflow-hidden"
      >
        <div
          className="tt-fill h-full rounded-full"
          style={{
            // a start that can still be seen
            width: value ? `max(8px, ${share * 100}%)` : 0,
            background: full
              ? '#32d583'
              : 'linear-gradient(90deg, #2f6bff, #6fe0ff)',
          }}
        />
      </div>
    </div>
  );
};

// How far a YouTube channel is from earning, one step at a time
export const EarningRoad: FC<{ channel: Channel }> = ({ channel }) => {
  const t = useT();
  const fetch = useFetch();
  const [picked, setPicked] = useState<number>();
  const load = useCallback(
    async () => (await fetch(`/analytics/${channel.id}/earning`)).json(),
    [channel.id]
  );
  const { data, isLoading } = useSWR<{ progress: EarningProgress | null }>(
    channel.refreshNeeded ? null : `earning-${channel.id}`,
    load,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    }
  );

  if (isLoading) {
    return (
      <div className="h-[176px] rounded-[18px] bg-newBgLineColor animate-pulse" />
    );
  }
  const now = data?.progress;
  if (!now) {
    return null;
  }

  const harder = newDayjs().format('YYYY-MM-DD') >= HARDER_FROM;
  const steps = [
    {
      goal: FANS,
      name: t('earning_fans', 'Fans can support you'),
      note: t('earning_fans_note', 'Memberships, Super Thanks, Shopping'),
    },
    {
      goal: harder ? ADS_HARDER : ADS,
      name: t('earning_ads', 'Ads pay you'),
      note: t('earning_ads_note', 'A share of the ads on your videos'),
    },
  ];
  const next = steps.findIndex((step) => !reached(now, step.goal));
  const shown = picked ?? (next === -1 ? steps.length - 1 : next);
  const { goal } = steps[shown];

  const missing = [
    now.subscribers < goal.subscribers &&
      t('earning_missing_subscribers', '{{count}} subscribers', {
        count: number(goal.subscribers - now.subscribers) as any,
      }),
    now.uploads < (goal.uploads || 0) &&
      t('earning_missing_uploads', '{{count}} public videos', {
        count: ((goal.uploads || 0) - now.uploads) as any,
      }),
    now.watchHours < goal.watchHours &&
      now.shortsViews < goal.shortsViews &&
      t(
        'earning_missing_views',
        '{{shorts}} Shorts views (or {{hours}} watch hours)',
        {
          shorts: number(goal.shortsViews - now.shortsViews),
          hours: number(Math.ceil(goal.watchHours - now.watchHours)),
        }
      ),
  ].filter(Boolean);

  return (
    <section className="tt-rise rounded-[18px] bg-newBgColorInner border border-newTableBorder overflow-hidden">
      <div className="grid grid-cols-[340px_minmax(0,1fr)] tablet:grid-cols-[290px_minmax(0,1fr)] mobile:!grid-cols-[minmax(0,1fr)]">
        <div className="p-[18px] flex flex-col gap-[14px] border-e border-newTableBorder mobile:border-e-0 mobile:border-b">
          <h2 className="flex items-center gap-[10px] text-[16px] font-[700] min-w-0">
            <PlatformIcon identifier="youtube" size={26} className="shrink-0" />
            <span className="truncate">
              {t('earning_title', 'The road to earning')}
            </span>
          </h2>
          <ol className="flex flex-col gap-[6px]">
            {steps.map((step, index) => {
              const full = reached(now, step.goal);
              return (
                <li key={step.name}>
                  <button
                    type="button"
                    aria-pressed={index === shown}
                    onClick={() => setPicked(index)}
                    className={clsx(
                      'w-full flex items-center gap-[12px] p-[8px] rounded-[12px] text-start transition-colors',
                      index === shown ? 'bg-boxFocused' : 'hover:bg-boxHover'
                    )}
                  >
                    <span
                      className={clsx(
                        'tt-ask-mark shrink-0 w-[34px] h-[34px] flex items-center justify-center text-[14px] font-[700]',
                        full && 'tt-earned'
                      )}
                    >
                      {full ? '✓' : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-[700]">
                        {step.name}
                      </span>
                      <span className="block text-[12px] text-textItemBlur">
                        {step.note}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="p-[18px] flex flex-col gap-[14px] justify-center min-w-0">
          <div className="text-[15px] leading-[22px]">
            {missing.length ? (
              <>
                {t('earning_missing', 'Still to go:')}{' '}
                <b className="font-[700]">{missing.join(' + ')}</b>
              </>
            ) : (
              <b className="font-[700] text-[#32d583]">
                {t(
                  'earning_reached',
                  'Reached. Apply in the Earn tab of YouTube Studio.'
                )}
              </b>
            )}
          </div>
          <div className="grid grid-cols-2 mobile:grid-cols-1 gap-x-[28px] gap-y-[14px]">
            <Bar
              label={t('earning_subscribers', 'Subscribers')}
              value={now.subscribers}
              goal={goal.subscribers}
            />
            {goal.uploads ? (
              <Bar
                label={t('earning_uploads', 'Public videos, 90 days')}
                value={now.uploads}
                goal={goal.uploads}
              />
            ) : (
              <div className="mobile:hidden" />
            )}
            <Bar
              label={t('earning_shorts', 'Shorts views, 90 days')}
              value={now.shortsViews}
              goal={goal.shortsViews}
            />
            <Bar
              label={t('earning_hours', 'or watch hours, 365 days')}
              value={now.watchHours}
              goal={goal.watchHours}
            />
          </div>
          <div className="text-[12px] leading-[18px] text-textItemBlur">
            {t(
              'earning_estimate',
              'Shorts views or watch hours, one of the two is enough. An estimate, the Earn tab of YouTube Studio has the exact numbers.'
            )}
            {!harder && shown === 1 && (
              <>
                {' '}
                <span className="text-[#f5c542]">
                  {t(
                    'earning_harder',
                    'From 01/02/2027 YouTube asks for 20 million Shorts views or 8,000 watch hours.'
                  )}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
