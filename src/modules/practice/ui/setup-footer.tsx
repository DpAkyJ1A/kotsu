'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { Button } from '@/ui/button';
import { PlayIcon } from '@/ui/icons';
import { Switch } from '@/ui/switch';

import type { PracticeOptions } from '../core/options';
import { minutesFor } from '../core/selection';

type SetupFooterProps = {
  cards: number;
  options: PracticeOptions;
  isStarting: boolean;
  onOptions: (patch: Partial<PracticeOptions>) => void;
  onStart: () => void;
};

export function SetupFooter({
  cards,
  options,
  isStarting,
  onOptions,
  onStart,
}: SetupFooterProps) {
  const t = useTranslations('practice');
  const total = t('total', { cards });
  const time = t('time', { minutes: minutesFor(cards) });

  return (
    <div className="sticky bottom-(--tab-bar-inset) z-20 mt-auto border-t bg-background py-3">
      <div className="flex max-w-2xl flex-wrap items-center gap-x-6 gap-y-2 px-6">
        <p className="text-xs text-muted-foreground max-md:hidden">
          <span className="block text-sm font-semibold text-foreground">
            {total}
          </span>
          {time}
        </p>
        <Option
          label={t('mix')}
          checked={options.mix}
          onChange={(mix) => {
            onOptions({ mix });
          }}
        />
        <Option
          label={t('favourWeak')}
          checked={options.favourWeak}
          onChange={(favourWeak) => {
            onOptions({ favourWeak });
          }}
        />
        <Button
          size="lg"
          className="ml-auto max-md:w-full max-md:justify-between"
          disabled={cards === 0 || isStarting}
          onClick={onStart}
        >
          <span className="grid justify-items-start">
            {t('start')}
            <small className="text-xs font-medium opacity-80 md:hidden">
              {t('totalAndTime', { total, time })}
            </small>
          </span>
          <PlayIcon />
        </Button>
      </div>
    </div>
  );
}

type OptionProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function Option({ label, checked, onChange }: OptionProps) {
  const id = useId();

  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
