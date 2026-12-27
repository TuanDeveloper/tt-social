'use client';

import { FC } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

// Every channel of the post next to each other, each on its own phone. The
// preview itself is drawn by the provider of the channel (high.order.provider),
// which has the text and the settings of that channel.
export const AllPreviews: FC = () => {
  const t = useT();
  const {
    selectedIntegrations,
    date,
    channelDates,
    setCurrent,
    setHide,
    setPreviewAll,
    setPreviewTarget,
  } = useLaunchStore(
    useShallow((state) => ({
      selectedIntegrations: state.selectedIntegrations,
      date: state.date,
      channelDates: state.channelDates,
      setCurrent: state.setCurrent,
      setHide: state.setHide,
      setPreviewAll: state.setPreviewAll,
      setPreviewTarget: state.setPreviewTarget,
    }))
  );

  return (
    <div className="order-1 flex-1 min-w-0 flex gap-[20px] tablet:gap-[14px] overflow-x-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner">
      {selectedIntegrations.map(({ integration }) => (
        <section
          key={integration.id}
          aria-label={integration.name}
          className="tt-rise flex-1 min-w-[280px] max-w-[440px] mx-auto flex flex-col gap-[12px]"
        >
          <div className="shrink-0 flex items-center gap-[10px] min-w-0">
            <PlatformIcon
              identifier={integration.identifier}
              size={28}
              className="shrink-0"
              iconClassName="rounded-[8px]"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[15px] leading-[20px] font-[700] truncate">
                {integration.name}
              </div>
              <div className="text-[13px] leading-[18px] text-textItemBlur">
                {(channelDates[integration.id] || date).format(
                  'DD/MM/YYYY HH:mm'
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setHide(true);
                setCurrent(integration.id);
                setPreviewAll(false);
              }}
              className="shrink-0 h-[40px] px-[16px] rounded-[12px] border border-newTableBorder bg-newBgColorInner text-[14px] font-[600] transition-colors hover:border-textItemFocused hover:text-textItemFocused"
            >
              {t('composer_edit_channel', 'Edit')}
            </button>
          </div>
          <div className="flex-1 min-h-0 flex flex-col rounded-[40px] overflow-hidden border-[3px] border-newTableBorder bg-newBgColor">
            <div
              aria-hidden="true"
              className="shrink-0 h-[36px] flex items-center justify-center"
            >
              <span className="w-[84px] h-[8px] rounded-full bg-newTableBorder" />
            </div>
            <div
              ref={(element) => setPreviewTarget(integration.id, element)}
              className="flex-1 min-h-0 relative overflow-x-hidden overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner"
            />
          </div>
        </section>
      ))}
    </div>
  );
};
