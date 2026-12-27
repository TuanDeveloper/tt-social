'use client';

import React, { FC, ReactNode, useCallback, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useRouter, useSearchParams } from 'next/navigation';
import { TeamsComponent } from '@gitroom/frontend/components/settings/teams.component';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { PublicComponent } from '@gitroom/frontend/components/public-api/public.component';
import { Webhooks } from '@gitroom/frontend/components/webhooks/webhooks';
import { Sets } from '@gitroom/frontend/components/sets/sets';
import { SignaturesComponent } from '@gitroom/frontend/components/settings/signatures.component';
import { Autopost } from '@gitroom/frontend/components/autopost/autopost';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { GlobalSettings } from '@gitroom/frontend/components/settings/global.settings';
import { AppsComponent } from '@gitroom/frontend/components/settings/apps.component';
import { ThirdPartyComponent } from '@gitroom/frontend/components/third-parties/third-party.component';
import { Plugs } from '@gitroom/frontend/components/plugs/plugs';
import { MembersComponent } from '@gitroom/frontend/components/settings/members.component';
import { ChevronLeftIcon } from '@gitroom/frontend/components/ui/icons';

interface Section {
  tab: string;
  label: string;
  note: string;
  icon: ReactNode;
  content: ReactNode;
}

const icon = (path: string) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

const icons = {
  general: icon(
    'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5'
  ),
  teams: icon(
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.900 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.200M18.500 15c1.800.800 2.800 2.500 3 5'
  ),
  members: icon(
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.4-3.6 3-5.5 6.5-5.5 1.3 0 2.5.3 3.5.8M15.5 17.5l2.2 2.2 4-4.2'
  ),
  signatures: icon(
    'M3 17c3 0 5-11 7.500-11 2 0-1 10 1.500 10 1.500 0 2-3 3.500-3s1 3 5.500 3M3 21h18'
  ),
  sets: icon('M12 3 3 8l9 5 9-5-9-5ZM3 12.500l9 5 9-5M3 17l9 5 9-5'),
  autopost: icon(
    'M5 19a1 1 0 1 0 0-.010M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16'
  ),
  plugs: icon('M4 13V9l11-5v14L4 13ZM7 14.500V19h3v-3M18.500 8.500a4 4 0 0 1 0 5'),
  integrations: icon(
    'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8ZM12 17v4'
  ),
  agents: icon('m8 7-5 5 5 5M16 7l5 5-5 5M13.500 4l-3 16'),
  webhooks: icon(
    'M10 14a4 4 0 0 0 6 .500l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.500l-3 3a4 4 0 0 0 5.700 5.700L12 17'
  ),
  apps: icon('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'),
};

// The settings: a board of tiles, a click opens one of them in the whole page.
// The open one is in the address, so back and a reload work.
export const SettingsPopup: FC = () => {
  const { isGeneral } = useVariables();
  const user = useUser();
  const router = useRouter();
  const url = useSearchParams();
  const t = useT();
  const form = useForm();

  const showLogout = !url.get('onboarding') || user?.tier?.current === 'FREE';
  const paid = user?.tier?.current !== 'FREE';
  const manager = isGeneral && user?.role !== 'USER';
  const canManageApps = !!user?.tier?.public_api && manager && showLogout;

  const groups = useMemo(() => {
    const list: { title: string; sections: (Section | false)[] }[] = [
      {
        title: t('settings_group_account', 'Account'),
        sections: [
          {
            tab: 'global_settings',
            label: t('settings_general', 'General'),
            note: t(
              'settings_general_note',
              'Time zone, clock, emails and short links'
            ),
            icon: icons.general,
            content: <GlobalSettings />,
          },
          !!user?.owner && {
            tab: 'members',
            label: t('members', 'Members'),
            note: t('settings_members_note', 'Who can have an account here'),
            icon: icons.members,
            content: <MembersComponent />,
          },
          !!user?.tier?.team_members &&
            manager && {
              tab: 'teams',
              label: t('teams', 'Teams'),
              note: t('settings_teams_note', 'Who can post with you'),
              icon: icons.teams,
              content: <TeamsComponent />,
            },
        ],
      },
      {
        title: t('settings_group_posting', 'Posting'),
        sections: [
          paid && {
            tab: 'signatures',
            label: t('signatures', 'Signatures'),
            note: t(
              'settings_signatures_note',
              'Text added at the end of your posts'
            ),
            icon: icons.signatures,
            content: <SignaturesComponent />,
          },
          paid && {
            tab: 'sets',
            label: t('sets', 'Sets'),
            note: t(
              'settings_sets_note',
              'Channels and content saved to use again'
            ),
            icon: icons.sets,
            content: <Sets />,
          },
          !!user?.tier?.autoPost && {
            tab: 'autopost',
            label: t('auto_post', 'Auto Post'),
            note: t(
              'settings_autopost_note',
              'Drafts made from the news of a website'
            ),
            icon: icons.autopost,
            content: <Autopost />,
          },
          {
            tab: 'plugs',
            label: t('plugs', 'Plugs'),
            note: t(
              'settings_plugs_note',
              'Actions after a post reaches enough likes'
            ),
            icon: icons.plugs,
            content: <Plugs />,
          },
        ],
      },
      {
        title: t('settings_group_connections', 'Connections'),
        sections: [
          canManageApps && {
            tab: 'agents',
            label: t('agents_dev', 'Agents / Dev'),
            note: t(
              'settings_agents_note',
              'Let Claude or your own code create posts'
            ),
            icon: icons.agents,
            content: <PublicComponent />,
          },
          {
            tab: 'integrations',
            label: t('integrations', 'Integrations'),
            note: t(
              'settings_integrations_note',
              'Outside tools that make pictures and videos'
            ),
            icon: icons.integrations,
            content: <ThirdPartyComponent />,
          },
          !!user?.tier?.webhooks && {
            tab: 'webhooks',
            label: t('webhooks_1', 'Webhooks'),
            note: t(
              'settings_webhooks_note',
              'Tell another website when a post goes out'
            ),
            icon: icons.webhooks,
            content: <Webhooks />,
          },
          {
            tab: 'apps',
            label: t('apps', 'Apps'),
            note: t('settings_apps_note', 'Apps allowed into your account'),
            icon: icons.apps,
            content: <AppsComponent canManageApps={canManageApps} />,
          },
        ],
      },
    ];
    return list
      .map((group) => ({
        ...group,
        sections: group.sections.filter((p): p is Section => !!p),
      }))
      .filter((group) => group.sections.length);
  }, [user, manager, paid, canManageApps, t]);

  const open = groups
    .flatMap((group) => group.sections)
    .find((section) => section.tab === url.get('tab'));

  const go = useCallback(
    (tab?: string) => () =>
      router.push(tab ? `/settings?tab=${tab}` : '/settings'),
    [router]
  );

  if (open) {
    return (
      <div className="flex-1 min-w-0 px-[20px] pb-[20px] mobile:px-[8px]">
        <div
          key={open.tab}
          className="tt-settings tt-rise max-w-[1080px] mx-auto flex flex-col gap-[18px]"
        >
          <button
            type="button"
            onClick={go()}
            className="self-start flex items-center gap-[6px] h-[40px] ps-[10px] pe-[16px] rounded-[13px] border border-newTableBorder bg-newBgColorInner text-[14px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
          >
            <ChevronLeftIcon size={18} />
            {t('settings', 'Settings')}
          </button>
          <FormProvider {...form}>{open.content}</FormProvider>
        </div>
      </div>
    );
  }

  let index = 0;
  return (
    <div className="flex-1 min-w-0 px-[20px] pb-[20px] mobile:px-[8px]">
      <div className="max-w-[1180px] mx-auto flex flex-col gap-[28px]">
        <div className="flex items-end gap-[16px] flex-wrap">
          <div className="flex-1 min-w-0">
            <h2 className="tt-wipe text-[36px] leading-[44px] mobile:text-[28px] mobile:leading-[36px] font-[700]">
              {t('settings', 'Settings')}
            </h2>
            <div className="text-[14px] text-textItemBlur truncate">
              {user?.email}
            </div>
          </div>
          {showLogout && (
            <div className="h-[40px] px-[16px] flex items-center rounded-[13px] border border-newTableBorder bg-newBgColorInner text-[14px] font-[600]">
              <LogoutComponent />
            </div>
          )}
        </div>
        {groups.map((group) => (
          <section key={group.title} className="flex flex-col gap-[12px]">
            <h3 className="text-[15px] font-[700] text-textItemBlur">
              {group.title}
            </h3>
            <div className="grid grid-cols-4 tablet:grid-cols-3 mobile:!grid-cols-2 gap-[14px] mobile:gap-[10px]">
              {group.sections.map((section) => (
                <button
                  key={section.tab}
                  type="button"
                  onClick={go(section.tab)}
                  style={{ '--i': index++ } as any}
                  className="tt-card tt-rise flex flex-col items-start text-start gap-[18px] mobile:gap-[12px] min-h-[164px] mobile:min-h-[150px] p-[20px] mobile:p-[14px] rounded-[20px] border border-newTableBorder bg-newBgColorInner"
                >
                  <span className="tt-ask-mark [--tt-ask:var(--new-textItemFocused)] w-[48px] h-[48px] flex items-center justify-center">
                    {section.icon}
                  </span>
                  <span className="flex flex-col gap-[4px]">
                    <span className="text-[16px] font-[700]">
                      {section.label}
                    </span>
                    <span className="text-[13px] leading-[18px] text-textItemBlur">
                      {section.note}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
