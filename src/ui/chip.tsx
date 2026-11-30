import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { PALETTE_TINT } from './palette-tint';

// A short status or tag, such as a card's "Review". The colours are `palette_color` from the database
const chipVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      color: {
        neutral: 'bg-muted text-muted-foreground',
        ...PALETTE_TINT,
      },
    },
    defaultVariants: { color: 'neutral' },
  },
);

type ChipProps = Omit<ComponentProps<'span'>, 'color'> &
  VariantProps<typeof chipVariants>;

export function Chip({ className, color, ...props }: ChipProps) {
  return (
    <span
      data-slot="chip"
      className={cn(chipVariants({ color }), className)}
      {...props}
    />
  );
}
