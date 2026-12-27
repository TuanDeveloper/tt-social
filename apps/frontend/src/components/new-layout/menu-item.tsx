'use client';
import { FC, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import Link from 'next/link';

// An entry of the dock: the icon over its name, with a light under the open one
export const MenuItem: FC<{
  label: string;
  icon: ReactNode;
  path: string;
  onClick?: () => void;
}> = ({ label, icon, path, onClick }) => {
  const currentPath = usePathname();
  const isActive = currentPath.indexOf(path) === 0;

  const className = clsx(
    'relative flex flex-col items-center justify-center gap-[4px] min-w-0 w-[88px] mobile:w-auto mobile:flex-1 h-[56px] rounded-[16px] text-[12px] mobile:text-[11px] font-[600] transition-colors hover:text-textItemFocused',
    isActive ? 'tt-dock-active text-textItemFocused' : 'text-textItemBlur'
  );

  const inner = (
    <>
      <span className="shrink-0 flex items-center justify-center w-[22px] h-[22px]">
        {icon}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {inner}
      </button>
    );
  }

  return (
    <Link
      prefetch={true}
      href={path}
      aria-current={isActive ? 'page' : undefined}
      {...(path.indexOf('http') === 0 && { target: '_blank' })}
      className={className}
    >
      {inner}
    </Link>
  );
};
