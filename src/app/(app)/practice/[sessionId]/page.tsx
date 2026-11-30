import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getTranslations } from 'next-intl/server';

import { MarkdownLine, MarkdownText } from '@/modules/docs';
import { SessionScreen } from '@/modules/practice';
import { loadSession } from '@/modules/practice/loaders';
import { isApplePlatform, shortcutKeys } from '@/ui/shortcut';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('practice') };
}

export default async function SessionPage({
  params,
}: PageProps<'/practice/[sessionId]'>) {
  const { sessionId } = await params;
  const [session, headerStore] = await Promise.all([
    loadSession(sessionId),
    headers(),
  ]);
  const isApple = isApplePlatform(headerStore.get('user-agent') ?? '');
  const sides = Object.fromEntries(
    session.cards.map(({ position, frontMarkdown, back }) => [
      position,
      {
        question: <MarkdownLine markdown={frontMarkdown} />,
        answer: <MarkdownText markdown={back} />,
      },
    ]),
  );

  return (
    <SessionScreen
      session={session}
      sides={sides}
      undoKeys={shortcutKeys('Mod-Z', { isApple })}
    />
  );
}
