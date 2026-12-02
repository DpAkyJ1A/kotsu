import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';

import { AccountLanguageMenu, toNextPath } from '@/modules/account';
import { TemplatePicker } from '@/modules/onboarding';
import {
  isOnboarded,
  loadTemplatePreviews,
} from '@/modules/onboarding/loaders';
import { CenteredScreen } from '@/ui/centered-screen';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding');
  return { title: t('title') };
}

export default async function OnboardingPage({
  searchParams,
}: PageProps<'/onboarding'>) {
  const next = toNextPath((await searchParams).next);
  if (await isOnboarded()) redirect(next);

  const t = await getTranslations('onboarding');

  return (
    <CenteredScreen
      corner={<AccountLanguageMenu locale={await getLocale()} />}
      className="max-w-3xl"
    >
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <TemplatePicker previews={await loadTemplatePreviews()} />
    </CenteredScreen>
  );
}
