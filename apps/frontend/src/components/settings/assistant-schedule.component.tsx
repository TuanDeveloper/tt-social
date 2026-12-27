'use client';

import React, { useCallback } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { Slider } from '@gitroom/react/form/slider';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const useAssistantSchedule = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch('/settings/assistant-schedule')).json();
  }, []);

  return useSWR<{ enabled: boolean }>('assistant-schedule', load);
};

const AssistantScheduleComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, isLoading, mutate } = useAssistantSchedule();

  const handleChange = useCallback(
    async (value: 'on' | 'off') => {
      const enabled = value === 'on';
      const response = await fetch('/settings/assistant-schedule', {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      });

      // never show an open lock the server did not save
      if (!response.ok) {
        await mutate();
        toaster.show(
          t('settings_not_updated', 'The setting could not be saved'),
          'warning'
        );
        return;
      }

      await mutate({ enabled }, { revalidate: false });
      toaster.show(t('settings_updated', 'Settings updated'), 'success');
    },
    [fetch, mutate, toaster, t]
  );

  return (
    <div className="tt-panel p-[22px] mobile:p-[16px] flex flex-col gap-[24px]">
      <div className="text-[16px] font-[700]">
        {t('assistant_schedule_title', 'Claude and other assistants')}
      </div>
      {isLoading ? (
        <div className="animate-pulse">{t('loading', 'Loading...')}</div>
      ) : (
        <div className="flex items-center justify-between gap-[24px]">
          <div className="flex flex-col flex-1">
            <div className="text-[14px]">
              {t('assistant_schedule', 'Let the assistant schedule posts')}
            </div>
            <div className="text-[12px] text-customColor18">
              {t(
                'assistant_schedule_description',
                'On: when you ask for it, the assistant schedules or publishes at once and nobody checks the post first. Off: it only prepares drafts and you press Schedule.'
              )}
            </div>
          </div>
          <Slider
            value={data?.enabled ? 'on' : 'off'}
            onChange={handleChange}
            fill={true}
          />
        </div>
      )}
    </div>
  );
};

export default AssistantScheduleComponent;
