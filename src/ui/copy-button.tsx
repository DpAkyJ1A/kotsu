'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { IconButton } from './icon-button';
import { CheckIcon, CopyIcon, XIcon } from './icons';
import { type CopyState, useCopyText } from './use-copy-text';

type CopyButtonProps = {
  value: string;
  labelOf: (state: CopyState) => string;
  className?: string;
};

const STATE_LOOK: Record<CopyState, string> = {
  idle: 'text-muted-foreground',
  copied: 'text-green-foreground hover:text-green-foreground',
  failed: 'text-destructive hover:text-destructive',
};

export function CopyButton({ value, labelOf, className }: CopyButtonProps) {
  const t = useTranslations('ui.copy');
  const { state, copy } = useCopyText();

  return (
    <>
      <IconButton
        size="sm"
        label={labelOf(state)}
        className={cn(STATE_LOOK[state], className)}
        onClick={() => {
          copy(value);
        }}
      >
        <CopyStateIcon state={state} />
      </IconButton>
      <span role="status" className="sr-only">
        {state === 'copied' && t('copied')}
        {state === 'failed' && t('failed')}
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
