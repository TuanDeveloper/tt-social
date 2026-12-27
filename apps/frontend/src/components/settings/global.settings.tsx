'use client';

import React from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import dynamic from 'next/dynamic';
import AuthenticationComponent from '@gitroom/frontend/components/settings/authentication.component';
import EmailNotificationsComponent from '@gitroom/frontend/components/settings/email-notifications.component';
import ShortlinkPreferenceComponent from '@gitroom/frontend/components/settings/shortlink-preference.component';
import AutoLinkPreviewComponent from '@gitroom/frontend/components/settings/auto-link-preview.component';
import AssistantScheduleComponent from '@gitroom/frontend/components/settings/assistant-schedule.component';
import DeleteAccountComponent from '@gitroom/frontend/components/settings/delete-account.component';

const MetricComponent = dynamic(
  () => import('@gitroom/frontend/components/settings/metric.component'),
  {
    ssr: false,
  }
);

export const GlobalSettings = () => {
  const t = useT();
  return (
    <div className="flex flex-col gap-[18px]">
      <h3 className="text-[30px] leading-[38px] font-[700]">
        {t('settings_general', 'General')}
      </h3>
      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[14px] items-start">
        <div className="flex flex-col gap-[14px] min-w-0">
          <AuthenticationComponent />
          <MetricComponent />
          <DeleteAccountComponent />
        </div>
        <div className="flex flex-col gap-[14px] min-w-0">
          <AssistantScheduleComponent />
          <EmailNotificationsComponent />
          <ShortlinkPreferenceComponent />
          <AutoLinkPreviewComponent />
        </div>
      </div>
    </div>
  );
};
