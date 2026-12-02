import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getTranslations } from 'next-intl/server';

import { PracticeSetup } from '@/modules/practice';
import { loadSetup } from '@/modules/practice/loaders';
import { isApplePlatform, shortcutKeys } from '@/ui/shortcut';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('practice') };
}

export default async function PracticePage() {
  const [setup, headerStore] = await Promise.all([loadSetup(), headers()]);
  const isApple = isApplePlatform(headerStore.get('user-agent') ?? '');

  return (
    <PracticeSetup
      setup={setup}
      startKeys={shortcutKeys('Mod-Enter', { isApple })}
    />
  );
}
