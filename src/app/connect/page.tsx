import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import { AccountLanguageMenu, ConnectAssistant } from '@/modules/account';
import { answerConnectRequestAction } from '@/modules/account/actions';
import { loadAccount, loadConnectRequest } from '@/modules/account/loaders';
import { CenteredScreen } from '@/ui/centered-screen';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('connect');
  return { title: t('pageTitle') };
}

export default async function ConnectPage({
  searchParams,
}: PageProps<'/connect'>) {
  const { email } = await loadAccount();
  const query = toQuery(await searchParams);
  const request = await loadConnectRequest(query);
  const corner = <AccountLanguageMenu locale={await getLocale()} />;

  if (!request) {
    const t = await getTranslations('connect');
    return (
      <CenteredScreen corner={corner}>
        <header className="grid gap-2">
          <h1 className="text-3xl font-bold text-balance">{t('expired')}</h1>
          <p className="text-muted-foreground">{t('expiredHint')}</p>
        </header>
      </CenteredScreen>
    );
  }

  return (
    <CenteredScreen
      corner={corner}
      className="max-w-lg md:[@media(height<45rem)]:-mt-10"
    >
      <ConnectAssistant
        request={request}
        email={email}
        onAnswer={answerConnectRequestAction.bind(null, query)}
      />
    </CenteredScreen>
  );
}

function toQuery(params: Record<string, string | string[] | undefined>) {
  return new URLSearchParams(
    Object.entries(params).flatMap(([name, value = []]) =>
      [value].flat().map((one) => [name, one]),
    ),
  ).toString();
}
