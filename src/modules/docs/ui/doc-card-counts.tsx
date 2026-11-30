import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import type { CardStatus } from '@/lib/card-statuses';

import { useDocCardCounts } from '../hooks/use-doc-card-counts';

const SHOWN_IN_ORDER = ['got_it', 'review', 'new'] as const;

const STATUS_DOTS = {
  got_it: 'bg-green-foreground',
  review: 'bg-amber-foreground',
  new: 'bg-muted-foreground',
} as const satisfies Record<CardStatus, string>;

export function DocCardCounts() {
  const t = useTranslations('docs.card.counts');
  const counts = useDocCardCounts();
  if (!counts?.total) return null;

  return (
    <p className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
      <span>{t('cards', { count: counts.total })}</span>
      {SHOWN_IN_ORDER.filter((status) => counts[status] > 0).map((status) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn('size-1.5 rounded-full', STATUS_DOTS[status])}
          />
          {t(status, { count: counts[status] })}
        </span>
      ))}
    </p>
  );
}
