import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { FileTextIcon, GalleryVerticalEndIcon, SearchIcon } from '@/ui/icons';
import { Kbd } from '@/ui/kbd';

import { Caret } from './caret';

const RESULTS = [
  { key: 'firstResult', Icon: FileTextIcon },
  { key: 'secondResult', Icon: GalleryVerticalEndIcon },
] as const;

type SearchPieceProps = { taps: number };

export function SearchPiece({ taps }: SearchPieceProps) {
  const t = useTranslations('landing.samples');
  const picked = taps % RESULTS.length;
  const mark = (chunks: ReactNode) => (
    <mark className="rounded-[3px] bg-amber px-px text-amber-foreground">
      {chunks}
    </mark>
  );

  return (
    <div className="w-[250px] overflow-hidden rounded-xl bg-card text-[12px] shadow-md ring-1 ring-foreground/10">
      <p className="flex items-center gap-2 border-b border-border px-3 py-2.5 font-semibold">
        <SearchIcon className="size-3.5 text-muted-foreground" />
        {t('searchQuery')}
        <Caret />
        <Kbd className="ml-auto text-foreground/65">{'⌘K'}</Kbd>
      </p>
      <p className="px-3 pt-2 text-[10px] font-bold text-muted-foreground">
        {t('searchGroup')}
      </p>
      <ul className="pb-1">
        {RESULTS.map(({ key, Icon }, index) => (
          <li
            key={key}
            className={cn(
              'flex items-center gap-2 px-3 py-[7px] whitespace-nowrap',
              index === picked && 'bg-muted',
            )}
          >
            <Icon className="size-3.5 text-muted-foreground" />
            <span className="truncate">{t.rich(key, { mark })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
