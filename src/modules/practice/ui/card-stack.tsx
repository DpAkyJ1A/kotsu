import { cn } from 'cn';
import type { ReactNode } from 'react';

type CardStackProps = { cardsBehind: number; children: ReactNode };

const PEEKS = [
  'translate-y-2.5 scale-x-[.94] md:translate-y-3',
  'translate-y-5 scale-x-[.88] opacity-60 md:translate-y-6',
];

export function CardStack({ cardsBehind, children }: CardStackProps) {
  return (
    <div className="relative mb-5 flex min-h-0 w-full max-w-136 flex-1 md:h-90 md:flex-none">
      {PEEKS.slice(0, cardsBehind)
        .reverse()
        .map((peek) => (
          <div
            key={peek}
            aria-hidden
            className={cn('absolute inset-0 rounded-2xl border bg-muted', peek)}
          />
        ))}
      {children}
    </div>
  );
}
