'use client';

import { useTranslations } from 'next-intl';
import type { Ref } from 'react';

import { Button } from '@/ui/button';
import { IconButton } from '@/ui/icon-button';
import { MinusIcon, PlusIcon } from '@/ui/icons';

import { CountField } from './count-field';

type CountStepperProps = {
  name: string;
  count: number;
  most: number;
  onStep: (count: number) => void;
  onCount: (count: number) => void;
  focusRef: Ref<HTMLButtonElement>;
};

export function CountStepper({
  name,
  count,
  most,
  onStep,
  onCount,
  focusRef,
}: CountStepperProps) {
  const t = useTranslations('practice');
  const isFull = count >= most;

  return (
    <div className="flex shrink-0 items-center gap-2">
      <div className="flex items-center rounded-lg border border-input bg-background">
        <IconButton
          ref={isFull ? focusRef : undefined}
          size="sm"
          label={t('fewer', { name })}
          onClick={() => {
            onStep(count - 1);
          }}
        >
          <MinusIcon />
        </IconButton>
        <CountField name={name} count={count} most={most} onCount={onCount} />
        <IconButton
          ref={isFull ? undefined : focusRef}
          size="sm"
          label={t('more', { name })}
          disabled={isFull}
          onClick={() => {
            onStep(count + 1);
          }}
        >
          <PlusIcon />
        </IconButton>
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-label={t('allFrom', { name })}
        aria-disabled={isFull || undefined}
        className="border px-2.5 text-muted-foreground aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-violet aria-disabled:text-violet-foreground"
        onClick={() => {
          if (!isFull) onCount(most);
        }}
      >
        {t('all')}
      </Button>
    </div>
  );
}
