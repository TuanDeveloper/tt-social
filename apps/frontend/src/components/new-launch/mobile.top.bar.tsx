'use client';

import React, { FC, ReactNode, useState } from 'react';
import clsx from 'clsx';
import { useClickOutside } from '@mantine/hooks';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  ChevronLeftIcon,
  DropdownArrowIcon,
} from '@gitroom/frontend/components/ui/icons';

export interface MobileTopBarAction {
  label: string;
  variant: 'primary' | 'secondary' | 'tertiary';
  onClick: () => void;
}

// the composer header on phones: back, what is being written, and its tools
export const MobileTopBar: FC<{
  onBack: () => void;
  title: string;
  children?: ReactNode;
}> = ({ onBack, title, children }) => {
  const t = useT();
  return (
    <div className="hidden mobile:flex sticky top-0 z-[450] h-[60px] items-center gap-[12px] px-[12px] bg-newBgColorInner border-b border-newTableBorder select-none">
      <button
        type="button"
        onClick={onBack}
        aria-label={t('composer_close', 'Close')}
        className="shrink-0 w-[42px] h-[42px] rounded-[13px] border border-newTableBorder flex justify-center items-center"
      >
        <ChevronLeftIcon size={20} className="rtl:rotate-180" />
      </button>
      <div className="flex-1 min-w-0 truncate text-[19px] font-[700]">
        {title}
      </div>
      <div className="flex items-center gap-[10px]">{children}</div>
    </div>
  );
};

// under the thumb: when it goes out and the button that does it, the other
// ways to save are in the menu next to it
export const MobilePublishBar: FC<{
  actions: MobileTopBarAction[];
  disabled: boolean;
  loading: boolean;
  children: ReactNode;
}> = ({ actions, disabled, loading, children }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));
  const [main, ...others] = actions;

  return (
    <div className="hidden mobile:flex fixed bottom-0 inset-x-0 z-[445] h-[72px] items-center gap-[8px] px-[12px] bg-newBgColorInner border-t border-newTableBorder select-none">
      <div className="flex-1 min-w-0 flex">{children}</div>
      <div ref={ref} className="relative flex">
        <button
          type="button"
          disabled={disabled}
          onClick={main.onClick}
          className={clsx(
            'relative h-[46px] px-[16px] flex items-center justify-center text-[14px] font-[700] bg-btnPrimary text-white disabled:opacity-50',
            others.length ? 'rounded-s-[14px]' : 'rounded-[14px]'
          )}
        >
          {loading && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="animate-spin h-[20px] w-[20px] border-4 border-white border-t-transparent rounded-full" />
            </span>
          )}
          <span className={clsx(loading && 'invisible')}>{main.label}</span>
        </button>
        {!!others.length && (
          <button
            type="button"
            disabled={disabled}
            aria-expanded={open}
            aria-label={t('composer_other_ways', 'Other ways to save')}
            onClick={() => setOpen(!open)}
            className="h-[46px] w-[42px] flex items-center justify-center rounded-e-[14px] bg-btnPrimary text-white border-s border-white/25 disabled:opacity-50"
          >
            <DropdownArrowIcon size={16} rotated={!open} />
          </button>
        )}
        {open && (
          <div className="tt-ask absolute end-0 bottom-[100%] mb-[10px] w-[200px] p-[6px] flex flex-col rounded-[16px] border border-newTableBorder bg-newBgColorInner">
            {others.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  action.onClick();
                }}
                className="h-[44px] px-[14px] rounded-[11px] text-start text-[14px] font-[600] hover:bg-boxHover"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
