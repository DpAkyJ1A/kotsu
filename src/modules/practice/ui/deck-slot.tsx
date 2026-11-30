import { cn } from 'cn';
import { type ReactNode, useRef } from 'react';

import type { SlotRole } from '../core/deck-slots';
import { cssOf, type Pose } from '../core/pose';
import type { Leaning } from '../core/swipe';
import { FLIGHT_MS, useLanding } from '../hooks/use-landing';
import { useSlideBack } from '../hooks/use-slide-back';
import { SwipeMark } from './swipe-mark';

type DeckSlotProps = {
  role: SlotRole;
  pose: Pose;
  isFollowing: boolean;
  isHeldAway: boolean;
  leaning: Leaning | null;
  onLanded: () => void;
  onRelease: () => void;
  children: ReactNode;
};

const LAYER: Record<SlotRole, string> = {
  flying: 'pointer-events-none z-30',
  top: 'z-20',
  next: 'z-10',
  blank: 'z-0',
};

const MOVES = 'transition-[translate,rotate,scale,opacity] ease-out';

const FLIGHT_TIME = { transitionDuration: `${String(FLIGHT_MS)}ms` };

export function DeckSlot({
  role,
  pose,
  isFollowing,
  isHeldAway,
  leaning,
  onLanded,
  onRelease,
  children,
}: DeckSlotProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isTop = role === 'top';
  const moves = cn(MOVES, isFollowing && 'transition-none');
  useLanding(role === 'flying', onLanded);
  useSlideBack(ref, isHeldAway, onRelease);

  return (
    <div
      ref={ref}
      data-deck={role}
      aria-hidden={!isTop}
      inert={!isTop}
      className={cn('absolute inset-0', moves, LAYER[role])}
      style={{ ...cssOf(pose), ...FLIGHT_TIME }}
    >
      {children}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 rounded-2xl bg-muted',
          moves,
        )}
        style={{ opacity: pose.shade, ...FLIGHT_TIME }}
      />
      {leaning && <SwipeMark leaning={leaning} />}
    </div>
  );
}
