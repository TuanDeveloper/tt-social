import React from 'react';

export const LogoTextComponent = () => {
  return (
    <div className="flex items-center gap-[10px]">
      <svg
        width="38"
        height="38"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id="logo-text-tt"
            x1="6"
            y1="42"
            x2="42"
            y2="6"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="var(--new-brand)" />
            <stop offset="1" stopColor="var(--new-table-text-focused)" />
          </linearGradient>
        </defs>
        <g stroke="url(#logo-text-tt)" strokeWidth="5.5" strokeLinecap="round">
          <path d="M7 11H31M17 11V39" />
          <path d="M27 23H42M34 23V39" />
        </g>
      </svg>
      <span className="font-display text-[22px] font-[700] leading-none whitespace-nowrap">
        Tuấn Trần
      </span>
    </div>
  );
};
