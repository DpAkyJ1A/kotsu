import { cn } from 'cn';

const ARROWS = {
  'down-left': {
    path: 'M50 8 Q26 10 12 34 M8 22 L11 35 L23 32',
    width: 54,
    height: 44,
  },
  'up-right': {
    path: 'M4 26 Q18 22 33 7 M23 6 L34 5.5 L33.5 16',
    width: 44,
    height: 30,
  },
} as const;

type PencilArrowProps = {
  direction: keyof typeof ARROWS;
  className?: string;
};

export function PencilArrow({ direction, className }: PencilArrowProps) {
  const { path, width, height } = ARROWS[direction];

  return (
    <svg
      width={width}
      height={height}
      viewBox={[0, 0, width, height].join(' ')}
      aria-hidden
      className={cn(
        'shrink-0 overflow-visible fill-none stroke-current stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round]',
        className,
      )}
    >
      <path d={path} />
    </svg>
  );
}
