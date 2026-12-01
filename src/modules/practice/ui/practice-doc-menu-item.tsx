'use client';

import { useTranslations } from 'next-intl';

import { useDocCardCounts } from '@/modules/docs';
import { DropdownMenuItem } from '@/ui/dropdown-menu';
import { PlayIcon } from '@/ui/icons';

import { usePracticeOn } from '../hooks/use-practice-on';

export function PracticeDocMenuItem({ itemId }: { itemId: string }) {
  const t = useTranslations('practice');
  const counts = useDocCardCounts();
  const practice = usePracticeOn({ itemId });
  if (!counts?.total) return null;

  return (
    <DropdownMenuItem
      disabled={practice.isStarting}
      onSelect={(event) => {
        event.preventDefault();
        practice.start(counts.total);
      }}
    >
      <PlayIcon />
      {t('practiceDoc', { toPractise: counts.review + counts.new })}
    </DropdownMenuItem>
  );
}
