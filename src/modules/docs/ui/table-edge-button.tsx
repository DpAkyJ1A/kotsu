'use client';

import { cn } from 'cn';
import type { MouseEvent } from 'react';

import { PlusIcon } from '@/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

type TableEdgeButtonProps = {
  label: string;
  side: 'right' | 'bottom';
  onClick: () => void;
};

export function TableEdgeButton({
  label,
  side,
  onClick,
}: TableEdgeButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          contentEditable={false}
          aria-label={label}
          className={cn(
            'group/edge pointer-events-none absolute flex opacity-0 transition-opacity group-data-active/table:pointer-events-auto group-data-active/table:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 motion-reduce:transition-none',
            side === 'right'
              ? 'top-0 bottom-0 left-full w-5 pl-1'
              : 'top-full right-0 left-0 h-5 pt-1',
          )}
          onMouseDown={keepTheFocusInTheEditor}
          onClick={onClick}
        >
          <span className="grid flex-1 place-items-center rounded-sm text-muted-foreground group-hover/edge:bg-muted group-hover/edge:text-foreground">
            <PlusIcon className="size-3.5" />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

function keepTheFocusInTheEditor(event: MouseEvent) {
  event.preventDefault();
}
