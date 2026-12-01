'use client';

import { type ReactElement, useId } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

type OptionToggleProps = {
  icon: ReactElement;
  label: string;
  hint: string;
  checked: boolean;
  isUnavailable?: boolean;
  onChange: (checked: boolean) => void;
};

export function OptionToggle({
  icon,
  label,
  hint,
  checked,
  isUnavailable = false,
  onChange,
}: OptionToggleProps) {
  const hintId = useId();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-disabled={isUnavailable || undefined}
          aria-describedby={hintId}
          className="inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors not-aria-checked:not-aria-disabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-checked:border-transparent aria-checked:bg-violet aria-checked:text-violet-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&>svg]:size-4"
          onClick={() => {
            if (!isUnavailable) onChange(!checked);
          }}
        >
          {icon}
          {label}
        </button>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
      <span id={hintId} className="sr-only">
        {hint}
      </span>
    </Tooltip>
  );
}
