'use client';

import { FC, useCallback, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';

export type RegistrationMode = 'locked' | 'approval' | 'open';

export interface Member {
  id: string;
  email: string;
  name?: string;
  company: string;
  providerName: string;
  createdAt: string;
  access: 'approved' | 'pending' | 'rejected' | 'blocked';
  owner: boolean;
  channels: number;
}

// Only the owner of the server gets an answer, nobody else asks
export const useMembers = () => {
  const fetch = useFetch();
  const user = useUser();
  const load = useCallback(async () => {
    const response = await fetch('/members');
    if (!response.ok) {
      throw new Error('members');
    }
    return (await response.json()) as {
      mode: RegistrationMode;
      members: Member[];
    };
  }, []);
  return useSWR(user?.owner ? 'members' : null, load, {
    refreshInterval: 60000,
  });
};

const ModeIcon: FC<{ mode: RegistrationMode }> = ({ mode }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path
      d={
        mode === 'locked'
          ? 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.500v2'
          : mode === 'approval'
          ? 'M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3.5 20c.400-3.6 3-5.5 6.5-5.5 1 0 2 .200 2.8.500M15 18l2.2 2.200L21.5 16'
          : 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z'
      }
    />
  </svg>
);

const buttonClass =
  'h-[40px] px-[16px] rounded-[12px] text-[14px] font-[600] whitespace-nowrap transition-colors disabled:opacity-50';
const quietButton =
  'border border-newTableBorder hover:border-textItemFocused hover:text-textItemFocused';

export const MembersComponent: FC = () => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, error, mutate } = useMembers();
  // what is being saved: a mode or the id of a member
  const [saving, setSaving] = useState<string>();

  const save = useCallback(
    async (key: string, url: string, body: object, done: string) => {
      setSaving(key);
      try {
        const response = await fetch(url, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        if (!response.ok) {
          throw new Error('save');
        }
        await mutate();
        toaster.show(done, 'success');
      } catch (err) {
        toaster.show(
          t('members_save_failed', 'Not saved, please try again.'),
          'warning'
        );
      }
      setSaving(undefined);
    },
    [mutate, t]
  );

  const setMode = (mode: RegistrationMode, label: string) => async () => {
    if (mode === data?.mode) {
      return;
    }
    if (
      mode === 'open' &&
      !(await deleteDialog(
        t(
          'members_open_confirm',
          'Anyone with the address can make an account and use it at once, without asking you.'
        ),
        t('members_open_yes', 'Open it'),
        t('members_open_title', 'Let everyone in?'),
        t('cancel', 'Cancel')
      ))
    ) {
      return;
    }
    save(mode, '/members/mode', { mode }, label);
  };

  const setAccess =
    (member: Member, access: Member['access'], done: string) => async () => {
      if (
        access === 'blocked' &&
        !(await deleteDialog(
          t(
            'members_pause_confirm',
            '{{email}} is signed out at once and scheduled posts stop going out. Nothing is deleted.',
            { email: member.email, interpolation: { escapeValue: false } }
          ),
          t('members_pause', 'Pause'),
          t('members_pause_title', 'Pause this member?'),
          t('cancel', 'Cancel')
        ))
      ) {
        return;
      }
      save(member.id, `/members/${member.id}/access`, { access }, done);
    };

  const modes: { mode: RegistrationMode; label: string; note: string }[] = [
    {
      mode: 'locked',
      label: t('members_locked', 'Locked'),
      note: t('members_locked_note', 'Nobody can make a new account.'),
    },
    {
      mode: 'approval',
      label: t('members_approval', 'I approve'),
      note: t(
        'members_approval_note',
        'People sign up, and get in once you approve them.'
      ),
    },
    {
      mode: 'open',
      label: t('members_open', 'Open'),
      note: t('members_open_note', 'People sign up and get in at once.'),
    },
  ];

  const pending = data?.members.filter((p) => p.access === 'pending') || [];
  const others = data?.members.filter((p) => p.access !== 'pending') || [];

  const who = (member: Member) => (
    <div className="flex-1 min-w-0 max-w-full">
      <div className="text-[15px] font-[600] truncate" title={member.email}>
        {member.email}
      </div>
      <div className="text-[13px] text-textItemBlur">
        {[
          member.company,
          t('members_since', 'joined {{date}}', {
            date: fromUtc(member.createdAt).format('DD/MM/YYYY'),
            interpolation: { escapeValue: false },
          }),
          member.access !== 'pending' &&
            t('members_channels', '{{count}} channels', {
              count: member.channels,
            }),
        ]
          .filter(Boolean)
          .join(' · ')}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-[24px]">
      <div>
        <h3 className="text-[30px] leading-[38px] font-[700]">
          {t('members', 'Members')}
        </h3>
        <div className="text-[14px] text-textItemBlur mt-[4px]">
          {t(
            'members_note',
            'Who can have an account here. Only you see this page.'
          )}
        </div>
      </div>
      {!data ? (
        error ? (
          <div className="text-[14px] text-textItemBlur">
            {t(
              'overview_load_failed',
              "Couldn't load, reload the page to try again."
            )}
          </div>
        ) : (
          <div className="h-[300px] rounded-[20px] bg-newBgLineColor animate-pulse" />
        )
      ) : (
        <>
          <section className="flex flex-col gap-[12px]">
            <h4 id="members-mode" className="text-[16px] font-[700]">
              {t('members_mode', 'New accounts')}
            </h4>
            <div
              role="radiogroup"
              aria-labelledby="members-mode"
              className="grid grid-cols-3 mobile:!grid-cols-1 gap-[12px]"
            >
              {modes.map(({ mode, label, note }) => {
                const on = mode === data.mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!!saving}
                    onClick={setMode(
                      mode,
                      t('members_mode_saved', 'New accounts: {{mode}}', {
                        mode: label,
                        interpolation: { escapeValue: false },
                      })
                    )}
                    className={clsx(
                      'flex items-start gap-[14px] p-[18px] rounded-[18px] border text-start transition-colors',
                      on
                        ? 'border-btnPrimary bg-btnPrimary/10'
                        : 'border-newTableBorder bg-newBgColorInner hover:border-textItemFocused'
                    )}
                  >
                    <span
                      className={clsx(
                        'shrink-0 w-[42px] h-[42px] rounded-[13px] flex items-center justify-center',
                        on
                          ? 'bg-btnPrimary text-white'
                          : 'bg-newBgLineColor text-textItemBlur'
                      )}
                    >
                      <ModeIcon mode={mode} />
                    </span>
                    <span className="flex flex-col gap-[2px]">
                      <span className="text-[16px] font-[700]">{label}</span>
                      <span className="text-[13px] leading-[18px] text-textItemBlur">
                        {note}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {(!!pending.length || data.mode === 'approval') && (
            <section className="flex flex-col gap-[12px]">
              <h4 className="text-[16px] font-[700] flex items-center gap-[8px]">
                {t('members_pending', 'Waiting for you')}
                {!!pending.length && (
                  <span className="min-w-[22px] h-[22px] px-[6px] rounded-full bg-[#ff5a2e] text-[#1a0703] text-[12px] flex items-center justify-center">
                    {pending.length}
                  </span>
                )}
              </h4>
              <div className="tt-panel divide-y divide-newTableBorder">
                {pending.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-[12px] p-[16px] mobile:flex-col mobile:items-stretch"
                  >
                    {who(member)}
                    <div className="flex gap-[8px] mobile:child:flex-1">
                      <button
                        type="button"
                        disabled={!!saving}
                        onClick={setAccess(
                          member,
                          'rejected',
                          t('members_rejected_done', 'Turned down')
                        )}
                        className={clsx(buttonClass, quietButton)}
                      >
                        {t('members_reject', 'Turn down')}
                      </button>
                      <button
                        type="button"
                        disabled={!!saving}
                        onClick={setAccess(
                          member,
                          'approved',
                          t('members_approved_done', 'Approved, they can sign in')
                        )}
                        className={clsx(buttonClass, 'bg-btnPrimary text-white')}
                      >
                        {t('members_approve', 'Approve')}
                      </button>
                    </div>
                  </div>
                ))}
                {!pending.length && (
                  <div className="p-[16px] text-[14px] text-textItemBlur">
                    {t('members_pending_empty', 'Nobody is waiting.')}
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-[12px]">
            <h4 className="text-[16px] font-[700]">
              {t('members_all', 'Accounts')}
            </h4>
            <div className="tt-panel divide-y divide-newTableBorder">
              {others.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-[12px] p-[16px] mobile:flex-col mobile:items-start"
                >
                  {who(member)}
                  {member.owner ? (
                    <span className="text-[13px] font-[600] text-textItemFocused whitespace-nowrap">
                      {t('members_owner', 'Owner (you)')}
                    </span>
                  ) : member.access === 'approved' ? (
                    <button
                      type="button"
                      disabled={!!saving}
                      onClick={setAccess(
                        member,
                        'blocked',
                        t('members_paused_done', 'Paused')
                      )}
                      className={clsx(buttonClass, quietButton)}
                    >
                      {t('members_pause', 'Pause')}
                    </button>
                  ) : (
                    <>
                      <span className="text-[13px] font-[600] text-[#ff7a85] whitespace-nowrap">
                        {member.access === 'blocked'
                          ? t('members_paused', 'Paused')
                          : t('members_rejected', 'Turned down')}
                      </span>
                      <button
                        type="button"
                        disabled={!!saving}
                        onClick={setAccess(
                          member,
                          'approved',
                          t('members_approved_done', 'Approved, they can sign in')
                        )}
                        className={clsx(buttonClass, quietButton)}
                      >
                        {member.access === 'blocked'
                          ? t('members_reopen', 'Let back in')
                          : t('members_approve', 'Approve')}
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
