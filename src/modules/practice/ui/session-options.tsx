'use client';

import { useTranslations } from 'next-intl';

import { CrosshairIcon, ShuffleIcon } from '@/ui/icons';

import type { PracticeOptions } from '../core/options';
import { OptionToggle } from './option-toggle';

type SessionOptionsProps = {
  options: PracticeOptions;
  canMix: boolean;
  className?: string;
  onOptions: (patch: Partial<PracticeOptions>) => void;
};

export function SessionOptions({
  options,
  canMix,
  className,
  onOptions,
}: SessionOptionsProps) {
  const t = useTranslations('practice');

  return (
    <div className={className}>
      <OptionToggle
        icon={<ShuffleIcon />}
        label={t('mix')}
        hint={canMix ? t('mixHint') : t('mixNeedsTwo')}
        checked={options.mix}
        isUnavailable={!canMix}
        onChange={(mix) => {
          onOptions({ mix });
        }}
      />
      <OptionToggle
        icon={<CrosshairIcon />}
        label={t('favourWeak')}
        hint={t('favourWeakHint')}
        checked={options.favourWeak}
        onChange={(favourWeak) => {
          onOptions({ favourWeak });
        }}
      />
    </div>
  );
}
