import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { SessionScreen } from '@/modules/practice';
import { loadSession } from '@/modules/practice/loaders';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('practice') };
}

export default async function SessionPage({
  params,
}: PageProps<'/practice/[sessionId]'>) {
  const { sessionId } = await params;
  return <SessionScreen session={await loadSession(sessionId)} />;
}
