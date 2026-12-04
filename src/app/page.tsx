import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';

import { HOME_PATH } from '@/lib/sign-in-path';
import { VisitorLanguageMenu } from '@/modules/account';
import { Landing } from '@/modules/landing';
import { findCtx } from '@/server/ctx/get-ctx';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('landing');
  return { description: t('description') };
}

export default async function LandingPage() {
  if (await findCtx()) redirect(HOME_PATH);

  const [locale, format] = await Promise.all([getLocale(), getFormatter()]);

  return (
    <Landing
      languageMenu={<VisitorLanguageMenu locale={locale} />}
      month={format.dateTime(new Date(), { month: 'long' })}
    />
  );
}
