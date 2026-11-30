'use client';

import { useTranslations } from 'next-intl';
import type { Ref } from 'react';

import { IconButton } from '@/ui/icon-button';
import { MinusIcon, PlusIcon } from '@/ui/icons';

type CountStepperProps = {
  name: string;
  count: number;
  most: number;
  onCount: (count: number) => void;
  focusRef: Ref<HTMLButtonElement>;
};

export function CountStepper({
  name,
  count,
  most,
  onCount,
  focusRef,
}: CountStepperProps) {
  const t = useTranslations('practice');
  const isFull = count >= most;

  return (
    <div
      role="group"
      aria-label={t('count', { name })}
      className="flex shrink-0 items-center rounded-lg border border-input bg-background"
    >
      <IconButton
        ref={isFull ? focusRef : undefined}
        size="sm"
        label={t('fewer', { name })}
        onClick={() => {
          onCount(count - 1);
        }}
      >
        <MinusIcon />
      </IconButton>
      <output className="min-w-7 text-center text-sm font-semibold tabular-nums">
        {count}
      </output>
      <IconButton
        ref={isFull ? undefined : focusRef}
        size="sm"
        label={t('more', { name })}
        disabled={isFull}
        onClick={() => {
          onCount(count + 1);
        }}
      >
        <PlusIcon />
      </IconButton>
    </div>
  );
}
