'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';

import { Button } from '@/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

import { mostCardsFrom } from '../core/selection';
import type { CardCounts } from '../core/setup';
import { CountStepper } from './count-stepper';

type SetRowProps = {
  name: string;
  icon: ReactNode;
  counts: CardCounts;
  count: number | undefined;
  onTopOf?: string | undefined;
  onAdd: () => void;
  onCount: (count: number) => void;
  className?: string;
};

export function SetRow({
  name,
  icon,
  counts,
  count,
  onTopOf,
  onAdd,
  onCount,
  className,
}: SetRowProps) {
  const t = useTranslations('practice');
  const isFocusWaiting = useRef(false);
  const isChosen = count !== undefined;
  const most = mostCardsFrom(counts.cards);
  const details = t('counts', {
    cards: counts.cards,
    toReview: counts.review,
    new: counts.new,
  });

  function focusIfWaiting(button: HTMLButtonElement | null) {
    if (!button || !isFocusWaiting.current) return;
    isFocusWaiting.current = false;
    button.focus();
  }

  const add = (
    <Button
      ref={focusIfWaiting}
      variant="secondary"
      size="sm"
      aria-label={t('addSet', { name })}
      onClick={() => {
        isFocusWaiting.current = true;
        onAdd();
      }}
    >
      {t('add')}
    </Button>
  );

  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5',
        isChosen && 'border-border bg-sidebar',
        className,
      )}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="text-xs text-muted-foreground">
          {isChosen && onTopOf ? t('onTopDetails', { details }) : details}
        </p>
      </div>
      {isChosen ? (
        <CountStepper
          name={name}
          count={count}
          most={most}
          focusRef={focusIfWaiting}
          onStep={(next) => {
            const leavesTheButton = next < 1 || next >= most;
            if (leavesTheButton) isFocusWaiting.current = true;
            onCount(next);
          }}
          onCount={onCount}
        />
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>{add}</TooltipTrigger>
          {onTopOf && (
            <TooltipContent>{t('addOnTop', { shelf: onTopOf })}</TooltipContent>
          )}
        </Tooltip>
      )}
    </li>
  );
}
