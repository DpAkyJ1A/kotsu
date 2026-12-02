'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';

import type { PracticeOptions } from '../core/options';
import { minutesFor } from '../core/selection';
import { SessionOptions } from './session-options';
import { START_SHORTCUT, StartKeys } from './start-keys';

type SessionDockProps = {
  cards: number;
  startKeys: string;
  options: PracticeOptions;
  canMix: boolean;
  canStart: boolean;
  className?: string;
  onOptions: (patch: Partial<PracticeOptions>) => void;
  onStart: () => void;
};

export function SessionDock({
  cards,
  startKeys,
  options,
  canMix,
  canStart,
  className,
  onOptions,
  onStart,
}: SessionDockProps) {
  const t = useTranslations('practice');
  const total = t('total', { cards });
  const time = cards > 0 ? t('time', { minutes: minutesFor(cards) }) : '';

  return (
    <section
      aria-label={t('session')}
      className={cn(
        'pointer-events-none sticky bottom-(--tab-bar-inset) z-20 bg-linear-to-b from-transparent to-background to-50% px-4 pt-6 pb-4',
        className,
      )}
    >
      <div className="pointer-events-auto mx-auto grid max-w-2xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card/90 p-2 pl-4 shadow-lg backdrop-blur-md max-md:grid-cols-1 max-md:gap-2 max-md:pl-2">
        <p className="text-xs whitespace-nowrap text-muted-foreground max-md:hidden">
          <span className="block text-sm font-semibold text-foreground">
            {total}
          </span>
          {time}
        </p>
        <SessionOptions
          options={options}
          canMix={canMix}
          className="flex flex-wrap gap-2"
          onOptions={onOptions}
        />
        <Button
          size="lg"
          aria-keyshortcuts={START_SHORTCUT}
          className="max-md:w-full max-md:justify-between"
          disabled={!canStart}
          onClick={onStart}
        >
          <span className="grid justify-items-start">
            {t('start')}
            <small className="text-xs font-medium opacity-80 md:hidden">
              {time ? t('totalAndTime', { total, time }) : total}
            </small>
          </span>
          <StartKeys keys={startKeys} />
        </Button>
      </div>
    </section>
  );
}
