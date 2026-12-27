import { internalFetch } from '@gitroom/helpers/utils/internal.fetch';
export const dynamic = 'force-dynamic';
import { Register } from '@gitroom/frontend/components/auth/register';
import { Metadata } from 'next';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
import Link from 'next/link';
import { getT } from '@gitroom/react/translation/get.translation.service.backend';
import { LoginWithOidc } from '@gitroom/frontend/components/auth/login.with.oidc';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'TT Social' : 'Gitroom'} Register`,
  description: '',
};
export default async function Auth(params: {searchParams: Promise<{provider: string}>}) {
  const t = await getT();
  // the owner chooses it in the settings, no restart needed
  const { register, approval } = await (
    await internalFetch('/auth/can-register')
  ).json();
  // a provider sends people who already have an account back here too
  if (!register && !(await params?.searchParams)?.provider) {
    return (
      <>
        <LoginWithOidc />
        <div className="flex flex-col gap-[12px]">
          <h1 className="text-[30px] leading-[38px] font-[700]">
            {t('registration_is_disabled', 'Registration is disabled')}
          </h1>
          <div className="text-[15px] leading-[23px] text-textItemBlur">
            {t(
              'registration_is_disabled_note',
              'New accounts are closed for now. If you already have one, sign in.'
            )}
          </div>
          <Link
            className="mt-[8px] self-start underline hover:font-bold"
            href="/auth/login"
          >
            {t('login_instead', 'Login instead')}
          </Link>
        </div>
      </>
    );
  }
  return <Register approval={!!approval} />;
}
