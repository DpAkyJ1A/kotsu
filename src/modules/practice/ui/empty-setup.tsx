'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { NewDoc, useDocPlaces, useShelves } from '@/modules/shelves';
import { Button } from '@/ui/button';

import { NappingBee } from './napping-bee';

export function EmptySetup() {
  const t = useTranslations('practice');

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pt-2 pb-10 text-center low-and-wide:flex-row low-and-wide:gap-9 low-and-wide:pb-2 low-and-wide:text-left">
      <NappingBee />
      <div className="flex flex-col items-center low-and-wide:max-w-68 low-and-wide:items-start">
        <h2 className="text-xl font-bold tracking-tight text-balance">
          {t('empty')}
        </h2>
        <p className="mt-2 max-w-md text-balance text-muted-foreground">
          {t.rich('emptyHint', { command })}
        </p>
        <FirstStep />
      </div>
    </div>
  );
}

function command(chunks: ReactNode) {
  return (
    <span className="rounded-xs bg-violet px-1.5 font-bold whitespace-nowrap text-violet-foreground">
      {chunks}
    </span>
  );
}

function FirstStep() {
  const t = useTranslations();
  const { shelves } = useShelves();
  const hasDocs = useDocPlaces().length > 0;
  const [firstShelf] = shelves;

  if (firstShelf && !hasDocs) {
    return (
      <NewDoc shelfId={firstShelf.id}>
        <Button size="lg" className="mt-5">
          {t('shelves.docs.newDoc')}
        </Button>
      </NewDoc>
    );
  }

  return (
    <Button asChild size="lg" className="mt-5">
      <Link href="/shelves">{t('practice.goToShelves')}</Link>
    </Button>
  );
}
