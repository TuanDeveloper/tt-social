'use client';

export const Logo = ({ size = 60 }: { size?: number }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={size === 60 ? 'mt-[8px] shrink-0' : 'shrink-0'}
    >
      <defs>
        <linearGradient
          id="logo-tt"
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
      <g stroke="url(#logo-tt)" strokeWidth="5.5" strokeLinecap="round">
        <path d="M7 11H31M17 11V39" />
        <path d="M27 23H42M34 23V39" />
      </g>
    </svg>
  );
};
