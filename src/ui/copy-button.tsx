'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { Button } from './button';
import { IconButton } from './icon-button';
import { CheckIcon, CopyIcon, XIcon } from './icons';
import { type CopyState, useCopyText } from './use-copy-text';

type CopyButtonProps = {
  value: string;
  labelOf: (state: CopyState) => string;
  withText?: boolean;
  className?: string;
};

const STATE_LOOK: Record<CopyState, string> = {
  idle: 'text-muted-foreground',
  copied: 'text-green-foreground hover:text-green-foreground',
  failed: 'text-destructive hover:text-destructive',
};

export function CopyButton({
  value,
  labelOf,
  withText = false,
  className,
}: CopyButtonProps) {
  const t = useTranslations('ui.copy');
  const { state, copy } = useCopyText();
  const look = cn(STATE_LOOK[state], className);
  const copyTheValue = () => {
    copy(value);
  };

  return (
    <>
      {withText ? (
        <Button
          variant="ghost"
          size="sm"
          className={look}
          onClick={copyTheValue}
        >
          <CopyStateIcon state={state} />
          {labelOf(state)}
        </Button>
      ) : (
        <IconButton
          size="sm"
          label={labelOf(state)}
          className={look}
          onClick={copyTheValue}
        >
          <CopyStateIcon state={state} />
        </IconButton>
      )}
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
