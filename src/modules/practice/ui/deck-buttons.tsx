import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import type { ReviewResult } from '@/lib/review-results';
import { Button } from '@/ui/button';
import { CheckIcon, RotateCwIcon } from '@/ui/icons';

import { buttonScaleOf } from '../core/leaning';
import type { Leaning } from '../core/swipe';

type DeckButtonsProps = {
  tally: { review: number; gotIt: number };
  leaning: Leaning | null;
  isRevealed: boolean;
  onAnswer: (result: ReviewResult) => void;
  onToggleAnswer: () => void;
};

const ROUND_ON_PHONES = 'max-md:size-11 max-md:rounded-full max-md:px-0';

const GROWS = 'transition-[color,background-color,scale]';

export function DeckButtons({
  tally,
  leaning,
  isRevealed,
  onAnswer,
  onToggleAnswer,
}: DeckButtonsProps) {
  const t = useTranslations('practice');

  return (
    <div className="flex w-full max-w-136 items-start gap-3 md:grid md:grid-cols-3">
      <KeyHinted keys={'←'}>
        <Button
          size="lg"
          aria-keyshortcuts="ArrowLeft"
          className={cn(
            'w-full bg-amber text-amber-foreground hover:bg-amber/70',
            ROUND_ON_PHONES,
            GROWS,
          )}
          style={{ scale: buttonScaleOf(leaning, 'review') }}
          onClick={() => {
            onAnswer('review');
          }}
        >
          <RotateCwIcon />
          <span className="max-md:sr-only">{t('review')}</span>
          <Count value={tally.review} />
        </Button>
      </KeyHinted>
      <KeyHinted keys={t('spaceKey')} className="max-md:flex-1">
        <Button
          size="lg"
          aria-keyshortcuts="Space"
          aria-expanded={isRevealed}
          className="w-full"
          onClick={onToggleAnswer}
        >
          {isRevealed ? t('hideAnswer') : t('showAnswer')}
        </Button>
      </KeyHinted>
      <KeyHinted keys={'→'}>
        <Button
          size="lg"
          aria-keyshortcuts="ArrowRight"
          className={cn(
            'w-full bg-green text-green-foreground hover:bg-green/70',
            ROUND_ON_PHONES,
            GROWS,
          )}
          style={{ scale: buttonScaleOf(leaning, 'got_it') }}
          onClick={() => {
            onAnswer('got_it');
          }}
        >
          <span className="max-md:sr-only">{t('gotIt')}</span>
          <Count value={tally.gotIt} />
          <CheckIcon />
        </Button>
      </KeyHinted>
    </div>
  );
}

type KeyHintedProps = {
  keys: string;
  className?: string;
  children: ReactNode;
};

function KeyHinted({ keys, className, children }: KeyHintedProps) {
  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      {children}
      <span
        aria-hidden
        className="text-xs text-muted-foreground max-md:hidden pointer-coarse:hidden"
      >
        {keys}
      </span>
    </div>
  );
}

function Count({ value }: { value: number }) {
  return (
    <span
      aria-hidden
      className="rounded-full bg-current/15 px-1.5 text-xs leading-5 tabular-nums max-md:hidden"
    >
      {value}
    </span>
  );
}
