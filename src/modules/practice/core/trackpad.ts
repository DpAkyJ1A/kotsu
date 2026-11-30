import type { ReviewResult } from '@/lib/review-results';

import type { Offset } from './swipe';

export type WheelGesture =
  | { phase: 'idle' }
  | { phase: 'scrolling' }
  | { phase: 'following'; x: number }
  | { phase: 'spent' };

type WheelStep = {
  gesture: WheelGesture;
  isOurs: boolean;
  swiped: { result: ReviewResult; x: number } | null;
};

export const WHEEL_IDLE: WheelGesture = { phase: 'idle' };

export function wheelStep(
  gesture: WheelGesture,
  delta: Offset,
  distance: number,
): WheelStep {
  switch (gesture.phase) {
    case 'idle':
      return Math.abs(delta.x) > Math.abs(delta.y)
        ? follow(-delta.x, distance)
        : { gesture: { phase: 'scrolling' }, isOurs: false, swiped: null };
    case 'scrolling':
      return { gesture, isOurs: false, swiped: null };
    case 'following':
      return follow(gesture.x - delta.x, distance);
    case 'spent':
      return { gesture, isOurs: true, swiped: null };
  }
}

function follow(x: number, distance: number): WheelStep {
  if (Math.abs(x) < distance) {
    return { gesture: { phase: 'following', x }, isOurs: true, swiped: null };
  }
  return {
    gesture: { phase: 'spent' },
    isOurs: true,
    swiped: { result: x > 0 ? 'got_it' : 'review', x },
  };
}
