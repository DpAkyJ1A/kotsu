'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';

import { Button } from '@/ui/button';

import type { PracticeOptions } from '../core/options';
import { minutesFor, type PickedSet, type SetRef } from '../core/selection';
import { PickedList } from './picked-list';
import { SessionOptions } from './session-options';
import { SessionPile } from './session-pile';
import { START_SHORTCUT, StartKeys } from './start-keys';

type SessionPanelProps = {
  cards: number;
  startKeys: string;
  sets: readonly PickedSet[];
  options: PracticeOptions;
  canMix: boolean;
  canStart: boolean;
  className?: string;
  onOptions: (patch: Partial<PracticeOptions>) => void;
  onRemove: (set: SetRef) => void;
  onStart: () => void;
};

export function SessionPanel({
  cards,
  startKeys,
  sets,
  options,
  canMix,
  canStart,
  className,
  onOptions,
  onRemove,
  onStart,
}: SessionPanelProps) {
  const t = useTranslations('practice');
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-sidebar p-4',
        className,
      )}
    >
      <h2
        ref={title}
        id={titleId}
        tabIndex={-1}
        className="text-xs font-bold tracking-wide text-muted-foreground uppercase outline-none"
      >
        {t('session')}
      </h2>
      <SessionPile colors={sets.map(({ color }) => color)} cards={cards} />
      <p className="text-center text-xs text-muted-foreground">
        <span className="block text-sm font-semibold text-foreground">
          {t('total', { cards })}
        </span>
        {cards > 0 && t('time', { minutes: minutesFor(cards) })}
      </p>
      <PickedList
        sets={sets}
        onRemove={onRemove}
        onEmptied={() => title.current?.focus()}
      />
      <SessionOptions
        options={options}
        canMix={canMix}
        className="grid gap-2 border-t pt-3"
        onOptions={onOptions}
      />
      <Button
        size="lg"
        aria-keyshortcuts={START_SHORTCUT}
        className="w-full justify-between"
        disabled={!canStart}
        onClick={onStart}
      >
        {t('start')}
        <StartKeys keys={startKeys} />
      </Button>
    </section>
  );
}
