import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { XIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/page-header';

import type { Session } from '../core/session';

type SessionScreenProps = { session: Session };

export function SessionScreen({ session }: SessionScreenProps) {
  const t = useTranslations();

  return (
    <>
      <PageHeader>
        <h1 className="text-2xl font-bold tracking-tight">
          {t('nav.practice')}
        </h1>
        <Button asChild variant="ghost" className="ml-auto">
          <Link href="/practice">
            <XIcon />
            {t('practice.exit')}
          </Link>
        </Button>
      </PageHeader>
      <p className="px-6 text-sm text-muted-foreground">
        {t('practice.total', { cards: session.cards.length })}
      </p>
    </>
  );
}
