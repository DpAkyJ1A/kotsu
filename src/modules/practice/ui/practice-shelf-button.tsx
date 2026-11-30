'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import type { PaletteColor } from '@/lib/palette-colors';
import { PlayIcon } from '@/ui/icons';
import { PALETTE_TINT } from '@/ui/palette-tint';

import type { CardCounts } from '../core/setup';
import { usePracticeOn } from '../hooks/use-practice-on';

type PracticeShelfButtonProps = {
  shelfId: string;
  color: PaletteColor;
  counts: CardCounts;
};

export function PracticeShelfButton({
  shelfId,
  color,
  counts,
}: PracticeShelfButtonProps) {
  const t = useTranslations('practice');
  const practice = usePracticeOn({ shelfId });

  return (
    <button
      type="button"
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:hover:brightness-125 [&>svg]:size-4 [&>svg]:shrink-0',
        PALETTE_TINT[color],
      )}
      disabled={practice.isStarting}
      onClick={() => {
        practice.start(counts.cards);
      }}
    >
      <span className="grid">
        <span className="text-sm font-semibold">{t('practiceShelf')}</span>
        <span className="text-xs font-medium opacity-80">
          {t('counts', {
            cards: counts.cards,
            toReview: counts.review,
            new: counts.new,
          })}
        </span>
      </span>
      <PlayIcon />
    </button>
  );
}
