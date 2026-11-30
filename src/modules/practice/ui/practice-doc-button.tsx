'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import type { PaletteColor } from '@/lib/palette-colors';
import { useDocCardCounts } from '@/modules/docs';
import { PlayIcon } from '@/ui/icons';
import { PALETTE_TINT } from '@/ui/palette-tint';

import { usePracticeOn } from '../hooks/use-practice-on';

type PracticeDocButtonProps = { itemId: string; color: PaletteColor };

export function PracticeDocButton({ itemId, color }: PracticeDocButtonProps) {
  const t = useTranslations('practice');
  const counts = useDocCardCounts();
  const practice = usePracticeOn({ itemId });
  if (!counts?.total) return null;

  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-[filter] select-none hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:hover:brightness-125 [&>svg]:size-4',
        PALETTE_TINT[color],
      )}
      disabled={practice.isStarting}
      onClick={() => {
        practice.start(counts.total);
      }}
    >
      <PlayIcon />
      {t('practiceDoc', { toPractise: counts.review + counts.new })}
    </button>
  );
}
