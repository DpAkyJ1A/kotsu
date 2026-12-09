'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { CopyButton } from '@/ui/copy-button';

type CopyFieldProps = { label: string; value: string; isSecret?: boolean };

export function CopyField({ label, value, isSecret = false }: CopyFieldProps) {
  const labelId = useId();

  return (
    <figure aria-labelledby={labelId} className="grid gap-1.5">
      <figcaption id={labelId} className="text-sm font-semibold">
        {label}
      </figcaption>
      <div
        className={cn(
          'flex items-start gap-1 rounded-lg border bg-muted/50 p-1 pl-3',
          isSecret && 'border-primary/40 bg-primary/8',
        )}
      >
        <pre
          className={cn(
            'min-w-0 flex-1 py-1.5 font-mono text-xs leading-5 wrap-anywhere whitespace-pre-wrap',
            isSecret && 'font-medium',
          )}
        >
          {value}
        </pre>
        <FieldCopyButton label={label} value={value} />
      </div>
    </figure>
  );
}

function FieldCopyButton({ label, value }: Omit<CopyFieldProps, 'isSecret'>) {
  const t = useTranslations('settings.assistants');

  return (
    <CopyButton
      value={value}
      labelOf={(state) => `${t(`copyStates.${state}`)} ${label}`}
      className="shrink-0"
    />
  );
}
