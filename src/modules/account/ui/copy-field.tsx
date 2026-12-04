'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { IconButton } from '@/ui/icon-button';
import { CopyIcon } from '@/ui/icons';

import { useCopyText } from '../hooks/use-copy-text';

type CopyFieldProps = { label: string; value: string };

export function CopyField({ label, value }: CopyFieldProps) {
  const t = useTranslations('settings.assistants');
  const copyText = useCopyText();
  const labelId = useId();

  return (
    <figure aria-labelledby={labelId} className="grid gap-1.5">
      <figcaption id={labelId} className="text-sm font-semibold">
        {label}
      </figcaption>
      <div className="flex items-start gap-1 rounded-lg border bg-muted/50 py-1 pr-1 pl-3">
        <pre className="min-w-0 flex-1 py-1.5 font-mono text-xs wrap-anywhere whitespace-pre-wrap">
          {value}
        </pre>
        <IconButton
          label={t('copy', { what: label })}
          size="sm"
          className="text-muted-foreground"
          onClick={() => {
            copyText(value);
          }}
        >
          <CopyIcon />
        </IconButton>
      </div>
    </figure>
  );
}
