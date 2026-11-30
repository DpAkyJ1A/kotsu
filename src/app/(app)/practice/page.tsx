import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { PracticeSetup } from '@/modules/practice';
import { loadSetup } from '@/modules/practice/loaders';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('practice') };
}

export default async function PracticePage() {
  return <PracticeSetup setup={await loadSetup()} />;
}
