import React, { useCallback, useMemo } from 'react';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useRouter } from 'next/navigation';
import useSWR, { useSWRConfig } from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { SetSelectionModal } from '@gitroom/frontend/components/launches/calendar';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { ModalWrapperComponent } from '@gitroom/frontend/components/new-launch/modal.wrapper.component';

interface CreatePostOptions {
  // the next free posting time without one
  date?: dayjs.Dayjs;
  // the channels to start with
  channels?: string[];
  signature?: string;
}

// Opens the composer. It doesn't need the calendar, so any page can use it.
export const useCreatePost = () => {
  const fetch = useFetch();
  const modal = useModals();
  const router = useRouter();
  const t = useT();
  const { mutate } = useSWRConfig();
  const { data } = useIntegrationList();
  const integrations = useMemo(
    () => orderBy(data, ['type', 'disabled', 'identifier'], ['desc', 'asc', 'asc']),
    [data]
  );
  const loadSets = useCallback(async () => {
    return (await fetch('/sets')).json();
  }, []);
  const { data: loadedSets } = useSWR('sets', loadSets, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
  const sets = useMemo(
    () => (Array.isArray(loadedSets) ? loadedSets : []),
    [loadedSets]
  );

  // the calendar, its list view and the overview all show the new post
  const reloadPosts = useCallback(() => {
    mutate(
      (key) =>
        typeof key === 'string' &&
        (key.startsWith('/posts-') || key.startsWith('overview-posts'))
    );
  }, [mutate]);

  const createAPost = useCallback(async (options: CreatePostOptions = {}) => {
    if (!integrations.length) {
      // no channel to post to yet: they are added from the calendar
      router.push('/launches');
      return;
    }

    const date =
      options.date ||
      fromUtc((await (await fetch('/posts/find-slot')).json()).date);

    const set: any = !sets.length
      ? undefined
      : await new Promise((resolve) => {
          modal.openModal({
            title: t('select_set', 'Select a Set'),
            closeOnClickOutside: true,
            closeOnEscape: true,
            withCloseButton: false,
            onClose: () => resolve('exit'),
            classNames: {
              modal: 'text-textColor',
            },
            children: (
              <SetSelectionModal
                sets={sets}
                onSelect={(selectedSet) => {
                  resolve(selectedSet);
                  modal.closeAll();
                }}
                onContinueWithoutSet={() => {
                  resolve(undefined);
                  modal.closeAll();
                }}
              />
            ),
          });
        });

    if (set === 'exit') return;

    modal.openModal({
      id: 'add-edit-modal',
      closeOnClickOutside: false,
      removeLayout: true,
      closeOnEscape: false,
      withCloseButton: false,
      askClose: true,
      fullScreen: true,
      classNames: {
        modal: 'w-[100%] max-w-[1400px] text-textColor',
      },
      children: (
        <AddEditModal
          allIntegrations={integrations.map((p) => ({
            ...p,
          }))}
          {...(set?.content ? { set: JSON.parse(set.content) } : {})}
          {...(options.signature && !set
            ? { onlyValues: [{ content: '\n' + options.signature }] }
            : {})}
          selectedChannels={options.channels}
          reopenModal={() => createAPost(options)}
          mutate={reloadPosts}
          integrations={integrations}
          date={date}
        />
      ),
      size: '80%',
      title: ``,
    });
  }, [integrations, sets, reloadPosts]);

  return createAPost;
};

// The round button in the middle of the dock
export const CreatePostButton = () => {
  const t = useT();
  const createAPost = useCreatePost();
  const label = t('menu_create_post', 'Create post');
  return (
    <button
      type="button"
      onClick={() => createAPost()}
      aria-label={label}
      // the one orange thing on the page
      style={{ '--new-btn-primary': '#ff5a2e' } as any}
      data-tooltip-id="tooltip"
      data-tooltip-content={label}
      className={clsx(
        'flex items-center justify-center tt-glow shrink-0 w-[60px] h-[60px] mobile:w-[50px] mobile:h-[50px] mx-[10px] mobile:mx-[2px] rounded-full bg-btnPrimary text-white'
      )}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 5V19M5 12H19"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
};
