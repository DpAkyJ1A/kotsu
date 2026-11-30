import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { XIcon } from '@/ui/icons';

import { buttonScaleOf } from '../core/leaning';
import type { Leaning } from '../core/swipe';

type SessionBarProps = {
  title: string;
  progress: { answered: number; total: number; current: number };
  undoKeys: string;
  leaning: Leaning | null;
  canSkip: boolean;
  canUndo: boolean;
  onSkip: () => void;
  onUndo: () => void;
};

const KEY_HINT =
  'text-xs font-normal text-muted-foreground max-md:hidden pointer-coarse:hidden';

export function SessionBar({
  title,
  progress,
  undoKeys,
  leaning,
  canSkip,
  canUndo,
  onSkip,
  onUndo,
}: SessionBarProps) {
  const t = useTranslations('practice');
  const { answered, total, current } = progress;

  return (
    <div className="px-4 pt-3 md:px-6 md:pt-4">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="justify-self-start"
        >
          <Link href="/practice">
            <XIcon />
            <span className="max-md:sr-only">{t('exit')}</span>
          </Link>
        </Button>
        <div className="min-w-0 text-center">
          <h1 className="truncate text-sm font-semibold">{title}</h1>
          <p className="text-xs text-muted-foreground tabular-nums">
            {t('cardOf', { current, total })}
          </p>
        </div>
        <div className="flex items-center gap-1 justify-self-end">
          <Button
            variant="ghost"
            size="sm"
            aria-keyshortcuts="ArrowUp"
            disabled={!canSkip}
            className="transition-[color,background-color,scale]"
            style={{ scale: buttonScaleOf(leaning, 'skip') }}
            onClick={onSkip}
          >
            {t('skip')}
            <span aria-hidden className={KEY_HINT}>
              {'↑'}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-keyshortcuts="Meta+Z Control+Z"
            disabled={!canUndo}
            className="max-md:hidden"
            onClick={onUndo}
          >
            {t('undo')}
            <span aria-hidden className={KEY_HINT}>
              {undoKeys}
            </span>
          </Button>
        </div>
      </header>
      <div
        aria-hidden
        className="mt-3 h-0.75 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${String((answered / total) * 100)}%` }}
        />
      </div>
    </div>
  );
}
