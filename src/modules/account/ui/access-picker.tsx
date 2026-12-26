import { useTranslations } from 'next-intl';
import { useId } from 'react';

import type { TokenScope } from '@/lib/token-scopes';
import { SegmentedControl, SegmentedControlItem } from '@/ui/segmented-control';

type AccessPickerProps = {
  options: readonly TokenScope[];
  value: TokenScope;
  onChange: (access: TokenScope) => void;
  disabled: boolean;
};

export function AccessPicker({
  options,
  value,
  onChange,
  disabled,
}: AccessPickerProps) {
  const t = useTranslations('settings.assistants');
  const labelId = useId();

  return (
    <div className="grid gap-1.5">
      <span id={labelId} className="text-sm font-semibold">
        {t('access')}
      </span>
      <SegmentedControl
        aria-labelledby={labelId}
        value={value}
        disabled={disabled}
        className="justify-self-start"
      >
        {options.map((option) => (
          <SegmentedControlItem
            key={option}
            value={option}
            onClick={() => {
              onChange(option);
            }}
          >
            {t(`scopes.${option}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <p className="text-xs text-muted-foreground">
        {t(`scopeHints.${value}`)}
      </p>
    </div>
  );
}
