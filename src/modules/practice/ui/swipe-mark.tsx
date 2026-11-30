import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import type { ReviewResult } from '@/lib/review-results';

import type { Leaning } from '../core/swipe';

const OUTLINE: Record<ReviewResult, string> = {
  got_it: 'ring-green-foreground',
  review: 'ring-amber-foreground',
  skip: 'ring-muted-foreground',
};

const LABEL = {
  got_it: 'gotIt',
  review: 'review',
  skip: 'skip',
} as const satisfies Record<ReviewResult, string>;

const STAMP: Record<ReviewResult, string> = {
  got_it: 'top-16 left-6 -rotate-12 text-green-foreground',
  review: 'top-16 right-6 rotate-12 text-amber-foreground',
  skip: 'bottom-16 left-1/2 -translate-x-1/2 -rotate-3 text-muted-foreground',
};

export function SwipeMark({ leaning }: { leaning: Leaning }) {
  const t = useTranslations('practice');

  return (
    <div
      aria-hidden
      data-mark={leaning.result}
      className="pointer-events-none absolute inset-0"
      style={{ opacity: leaning.strength }}
    >
      <div
        className={cn(
          'absolute inset-0 rounded-2xl ring-2',
          OUTLINE[leaning.result],
        )}
      />
      <span
        className={cn(
          'absolute rounded-xl border-3 border-current bg-card px-3 py-1 text-lg font-black tracking-wider uppercase',
          STAMP[leaning.result],
        )}
      >
        {t(LABEL[leaning.result])}
      </span>
    </div>
  );
}
