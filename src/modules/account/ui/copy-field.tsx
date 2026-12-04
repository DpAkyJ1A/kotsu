'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { Button } from '@/ui/button';
import { CheckIcon, CopyIcon, XIcon } from '@/ui/icons';

import { type CopyState, useCopyText } from '../hooks/use-copy-text';

type CopyFieldProps = { label: string; value: string; isSecret?: boolean };

export function CopyField({ label, value, isSecret = false }: CopyFieldProps) {
  const labelId = useId();

  return (
    <figure aria-labelledby={labelId} className="@container grid gap-1.5">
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
        <CopyButton label={label} value={value} />
      </div>
    </figure>
  );
}

const STATE_LOOK: Record<CopyState, string> = {
  idle: 'text-muted-foreground',
  copied: 'text-green-foreground hover:text-green-foreground',
  failed: 'text-destructive hover:text-destructive',
};

function CopyButton({ label, value }: Omit<CopyFieldProps, 'isSecret'>) {
  const t = useTranslations('settings.assistants');
  const { state, copy } = useCopyText();

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          'size-8 shrink-0 gap-1.5 px-0 @sm:w-auto @sm:px-2.5',
          STATE_LOOK[state],
        )}
        onClick={() => {
          copy(value);
        }}
      >
        <CopyStateIcon state={state} />
        <span className="sr-only @sm:not-sr-only">
          {t(`copyStates.${state}`)}
        </span>
        <span className="sr-only">{` ${label}`}</span>
      </Button>
      <span role="status" className="sr-only">
        {state === 'copied' && t('copied')}
        {state === 'failed' && t('copyFailed')}
      </span>
    </>
  );
}

function CopyStateIcon({ state }: { state: CopyState }) {
  switch (state) {
    case 'idle':
      return <CopyIcon />;
    case 'copied':
      return <CheckIcon />;
    case 'failed':
      return <XIcon />;
  }
}
