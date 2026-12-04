'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import type { Feature } from '../core/features';
import { useDeskDrag } from '../hooks/use-desk-drag';
import { DESK_LAYOUT } from './desk-layout';
import { DRAWINGS } from './drawings';

const LABEL_COLOR = {
  ready: 'font-bold text-foreground',
  building: 'font-bold text-blue-foreground',
  next: 'font-semibold text-muted-foreground',
} as const;

type DeskPieceProps = {
  feature: Feature;
  month: string;
  raise: () => number;
};

export function DeskPiece({ feature, month, raise }: DeskPieceProps) {
  const t = useTranslations('landing.features');
  const [taps, setTaps] = useState(0);
  const companion = useRef<HTMLDivElement>(null);
  const drag = useDeskDrag({
    onTap: () => {
      setTaps((count) => count + 1);
    },
    raise,
    follower: companion,
  });
  const { Drawing, Companion } = DRAWINGS[feature.id];
  const place = DESK_LAYOUT[feature.id];

  return (
    <>
      <div
        aria-hidden
        data-slot="desk-piece"
        data-feature={feature.id}
        {...drag}
        className={cn(
          'absolute origin-top-left [translate:var(--dx,0px)_var(--dy,0px)] [scale:calc(var(--desk-scale)*var(--lift,1))] cursor-grab touch-pan-y select-none hover:[--lift:1.025] data-held:cursor-grabbing data-held:drop-shadow-xl data-held:[--lift:1.06] motion-safe:transition-[scale] lg:touch-none',
          place.piece,
        )}
      >
        <Drawing taps={taps} month={month} />
        <span
          className={cn(
            'absolute text-[length:calc(12px/var(--desk-scale))] whitespace-nowrap',
            LABEL_COLOR[feature.status],
            place.label,
          )}
        >
          {t(feature.id)}
        </span>
      </div>
      {Companion && (
        <div
          ref={companion}
          aria-hidden
          data-slot="desk-companion"
          className={cn(
            'group/companion pointer-events-none absolute origin-top-left [translate:var(--dx,0px)_var(--dy,0px)] [scale:var(--desk-scale)] motion-safe:transition-[translate] motion-safe:duration-700 motion-safe:ease-out',
            place.piece,
          )}
        >
          <Companion />
        </div>
      )}
    </>
  );
}
