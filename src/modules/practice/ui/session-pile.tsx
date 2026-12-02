import { cn } from 'cn';

import type { PaletteColor } from '@/lib/palette-colors';
import { PALETTE_EDGE } from '@/ui/palette-edge';

const LAYER_OFFSETS = [
  'translate-x-6 -translate-y-4 rotate-12',
  'translate-x-4 -translate-y-2.5 rotate-8',
  'translate-x-2 -translate-y-1 rotate-4',
];

const CARD = 'absolute h-18 w-24 rounded-xl border shadow-md';

type SessionPileProps = {
  colors: readonly PaletteColor[];
  cards: number;
  className?: string;
};

export function SessionPile({ colors, cards, className }: SessionPileProps) {
  const shown = colors.slice(-LAYER_OFFSETS.length);
  const offsets = LAYER_OFFSETS.slice(LAYER_OFFSETS.length - shown.length);
  const layers = shown.map((color, index) => ({
    color,
    offset: offsets[index],
  }));

  return (
    <div
      aria-hidden
      className={cn('relative grid h-28 place-items-center', className)}
    >
      {layers.map(({ color, offset }) => (
        <span
          key={offset}
          className={cn(CARD, 'border-2 bg-card', PALETTE_EDGE[color], offset)}
        />
      ))}
      <span
        className={cn(
          CARD,
          'grid place-items-center text-3xl font-extrabold tracking-tight tabular-nums',
          cards === 0
            ? 'border-dashed text-muted-foreground shadow-none'
            : 'bg-card',
        )}
      >
        {cards}
      </span>
    </div>
  );
}
