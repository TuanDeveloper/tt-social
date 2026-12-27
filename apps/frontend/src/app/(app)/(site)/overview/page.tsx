export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { Overview } from '@gitroom/frontend/components/overview/overview';
import { isGeneralServerSide } from '@gitroom/helpers/utils/is.general.server.side';
export const metadata: Metadata = {
  title: `${isGeneralServerSide() ? 'TT Social' : 'Gitroom'} Overview`,
  description: '',
};
export default async function Index() {
  return <Overview />;
}
