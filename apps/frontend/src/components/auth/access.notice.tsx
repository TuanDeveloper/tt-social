'use client';

import { FC } from 'react';
import Link from 'next/link';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

// Instead of the form: the account exists but the owner has not let it in
export const AccessNotice: FC<{ access: string }> = ({ access }) => {
  const t = useT();
  const pending = access === 'pending';
  return (
    <div className="flex flex-col gap-[12px]">
      <h1 className="text-[30px] leading-[38px] font-[700]">
        {pending
          ? t('access_pending_title', 'Waiting for approval')
          : t('access_blocked_title', 'This account is not open')}
      </h1>
      <div className="text-[15px] leading-[23px] text-textItemBlur">
        {pending
          ? t(
              'access_pending',
              'Your account is made. You can sign in as soon as the owner approves it.'
            )
          : t(
              'access_blocked',
              'The owner has not let this account in. Contact them if you think this is a mistake.'
            )}
      </div>
      <Link
        href="/auth/login"
        className="mt-[8px] self-start underline hover:font-bold"
      >
        {t('access_back', 'Back to sign in')}
      </Link>
    </div>
  );
};
