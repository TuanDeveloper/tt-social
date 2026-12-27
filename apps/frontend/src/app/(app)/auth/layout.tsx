import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getT();

  return (
    <MantineWrapper>
      <Toaster />
      {/* one card over the picture */}
      <div className="relative isolate flex min-h-screen w-screen items-center justify-center p-[16px] text-white bg-[#080B1E]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-[2] bg-[url(/auth/room.webp)] bg-cover bg-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-[1] bg-[#080B1E]/75"
        />
        <ReturnUrlComponent />
        <AttributionComponent />
        <div className="tt-sheet w-full max-w-[460px] flex flex-col gap-[22px] p-[32px] max-sm:p-[20px] rounded-[28px] border border-[#28336B] bg-[#10173A]/95">
          <LogoTextComponent />
          <div className="flex">{children}</div>
          <div className="text-[13px] text-center text-[#B0BBE6]">
            {t(
              'auth_tagline',
              'Write once, schedule and publish to all your channels.'
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-[16px] text-[13px] text-[#B0BBE6]">
            <a href="/privacy" className="underline hover:text-white">
              {t('privacy_policy', 'Privacy Policy')}
            </a>
            <a href="/terms" className="underline hover:text-white">
              {t('terms_of_service', 'Terms of Service')}
            </a>
          </div>
        </div>
      </div>
    </MantineWrapper>
  );
}
