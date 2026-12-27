'use client';

import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { orderBy, uniqBy } from 'lodash';
import clsx from 'clsx';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import {
  PlatformIcon,
} from '@gitroom/frontend/components/ui/platform.icon.component';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { RenderAnalytics } from '@gitroom/frontend/components/platform-analytics/render.analytics';
import dayjs from 'dayjs';
import { Button } from '@gitroom/react/form/button';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';

// Every provider with channel analytics, for the empty state
const useAnalyticsProviders = (enabled: boolean) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await (await fetch('/integrations')).json()).social.filter(
      (p: any) => p.analyticsDays?.length
    );
  }, []);
  return useSWR(enabled ? 'analytics-providers' : null, load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    fallbackData: [],
  });
};

export const PlatformAnalytics = () => {
  const fetch = useFetch();
  const t = useT();
  const router = useRouter();

  // the overview opens a channel directly (?channel=)
  const channel = useSearchParams().get('channel');
  const [selected, setCurrent] = useState<number>();
  const [key, setKey] = useState(7);
  const [refresh, setRefresh] = useState(false);
  const toaster = useToaster();
  const reconnectSuggested = useReconnectSuggested('analytics');
  const load = useCallback(async () => {
    return (
      await (await fetch('/integrations/list')).json()
    ).integrations.filter((f: any) => f.analyticsDays?.length);
  }, []);
  const { data, isLoading } = useSWR('analytics-list', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    fallbackData: [],
  });
  const sortedIntegrations = useMemo(() => {
    return orderBy(
      data,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [data]);
  const current =
    selected ??
    Math.max(
      sortedIntegrations.findIndex((p: any) => p.id === channel),
      0
    );
  const { data: analyticsProviders } = useAnalyticsProviders(
    !isLoading && !sortedIntegrations.length
  );
  const currentIntegration = useMemo(() => {
    return sortedIntegrations[current];
  }, [current, sortedIntegrations]);
  const options = useMemo(() => {
    if (!currentIntegration) {
      return [];
    }
    // The ranges come from the provider (analyticsDays)
    const days: Record<number, string> = {
      7: t('7_days', '7 Days'),
      30: t('30_days', '30 Days'),
      90: t('90_days', '90 Days'),
    };
    return (currentIntegration.analyticsDays as number[])
      .filter((p) => days[p])
      .map((p) => ({
        key: p,
        value: days[p],
      }));
  }, [currentIntegration]);
  const keys = useMemo(() => {
    if (!currentIntegration) {
      return 7;
    }
    if (options.find((p) => p.key === key)) {
      return key;
    }
    return options[0]?.key;
  }, [key, currentIntegration]);

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-1 flex-col gap-[15px] transition-all items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  if (!sortedIntegrations.length && !isLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-col gap-[15px] transition-all flex-1 justify-center items-center text-center">
        <div>
          <img src="/peoplemarketplace.svg" />
        </div>
        <div className="text-[48px]">
          {t('can_t_show_analytics_yet', "Can't show analytics yet")}
          <br />
          {t(
            'you_have_to_add_social_media_channels',
            'You have to add Social Media channels'
          )}
        </div>
        {!!analyticsProviders.length && (
          <div className="text-[20px]">
            {t('supported', 'Supported:')}
            {uniqBy(
              analyticsProviders.map((p: any) => p.name),
              (p: string) => p.toLowerCase()
            ).join(', ')}
          </div>
        )}
        <Button onClick={() => router.push('/launches')}>
          {t(
            'go_to_the_calendar_to_add_channels',
            'Go to the calendar to add channels'
          )}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex-1 min-w-0 px-[20px] pb-[20px] mobile:px-[8px]">
      <div className="max-w-[1480px] mx-auto flex flex-col gap-[16px]">
        <h2 className="tt-wipe text-[36px] leading-[44px] mobile:text-[28px] mobile:leading-[36px] font-[700]">
          {t('menu_analytics', t('analytics', 'Analytics'))}
        </h2>
        <div className="flex gap-[10px] overflow-x-auto tt-no-scrollbar p-[2px]">
          {sortedIntegrations.map((integration, index) => {
            const on = currentIntegration.id === integration.id;
            const suggested =
              !!suggestedFeatures('analytics', integration).length;
            return (
              <div
                key={integration.id}
                className={clsx(
                  'shrink-0 flex items-center rounded-[16px] border transition-colors',
                  on
                    ? 'border-textItemFocused bg-boxFocused'
                    : 'border-newTableBorder bg-newBgColorInner hover:border-textItemFocused'
                )}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    if (integration.refreshNeeded) {
                      toaster.show(
                        t(
                          'analytics_reconnect_first',
                          'Please reconnect the channel from the calendar'
                        ),
                        'warning'
                      );
                      return;
                    }
                    setRefresh(true);
                    setTimeout(() => {
                      setRefresh(false);
                    }, 10);
                    setCurrent(index);
                  }}
                  className="flex items-center gap-[10px] h-[56px] ps-[10px] pe-[16px]"
                >
                  <ImageWithFallback
                    fallbackSrc={`/icons/platforms/${integration.identifier}.png`}
                    src={integration.picture}
                    className="rounded-[10px]"
                    alt=""
                    width={36}
                    height={36}
                  />
                  <span className="max-w-[180px] truncate text-[14px] font-[600]">
                    {integration.name}
                  </span>
                  <PlatformIcon
                    identifier={integration.identifier}
                    size={20}
                    iconClassName="rounded-[5px]"
                  />
                  {(integration.inBetweenSteps ||
                    integration.refreshNeeded) && (
                    <span className="text-[12px] font-[600] text-[#ff7a85]">
                      {t('analytics_needs_reconnect', 'Reconnect needed')}
                    </span>
                  )}
                </button>
                {suggested && (
                  <button
                    type="button"
                    data-tooltip-id="tooltip"
                    data-tooltip-content={t(
                      'reconnect_suggested',
                      'Reconnect suggested, click to see why.'
                    )}
                    aria-label={t(
                      'reconnect_suggested',
                      'Reconnect suggested, click to see why.'
                    )}
                    onClick={reconnectSuggested(integration)}
                    className="me-[10px] w-[28px] h-[28px] rounded-[9px] bg-amber-600 text-white font-[700]"
                  >
                    ↻
                  </button>
                )}
              </div>
            );
          })}
        </div>
      <div className="flex-1 min-w-0 flex-col flex gap-[12px]">
        {!!options.length && (
          <div className="flex-1 flex flex-col gap-[14px]">
            <div className="flex items-center justify-between gap-[12px] mobile:flex-col mobile:items-stretch">
              <div className="flex flex-col min-w-0">
                <div className="text-[18px] font-[600] truncate">
                  {currentIntegration?.name}
                </div>
                <div className="text-[13px] text-textItemBlur">
                  {currentIntegration?.identifier === 'tiktok' ? (
                    t('analytics_as_of_today', 'As of today')
                  ) : (
                    <>
                      {dayjs().subtract(keys, 'day').format('D MMM')} -{' '}
                      {dayjs().format('D MMM, YYYY')}
                    </>
                  )}
                </div>
              </div>
              {/* TikTok only gives today's totals, a period changes nothing */}
              <div
                className={clsx(
                  'flex p-[4px] border border-newTableBorder rounded-[8px] text-[14px] font-[500]',
                  currentIntegration?.identifier === 'tiktok' && 'hidden'
                )}
              >
                {options.map((option) => (
                  <button
                    type="button"
                    key={option.key}
                    onClick={() => setKey(option.key)}
                    className={clsx(
                      'pt-[6px] pb-[5px] px-[12px] min-w-[80px] text-center rounded-[6px] mobile:flex-1 mobile:min-w-0',
                      keys === option.key
                        ? 'text-textItemFocused bg-boxFocused'
                        : 'text-textItemBlur'
                    )}
                  >
                    {option.value}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              {!!keys && !!currentIntegration && !refresh && (
                <RenderAnalytics integration={currentIntegration} date={keys} />
              )}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
