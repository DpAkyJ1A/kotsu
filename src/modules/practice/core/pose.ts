import type { ReviewResult } from '@/lib/review-results';

import type { DeckSlot, Flight } from './deck-slots';
import type { Drag, Lean, Release } from './swipe';

export type Pose = {
  x: string;
  y: string;
  rotate: number;
  scaleX: number;
  opacity: number;
  shade: number;
};

export type Scene = {
  drag: Drag | null;
  lean: Lean | null;
  flights: Flight[];
  returning: Flight | null;
  isReduced: boolean;
};

const PEEK_STEP_REM = 0.75;
const PEEK_NARROWING = 0.06;
const DEEP_FADE = 0.4;
const STACK_SHARE = 0.25;
const FLIGHT_TO_STACK = 3;
const FLIGHT_TILT = 24;
const SKIP_TILT = 6;

const REST: Pose = {
  x: '0px',
  y: '0px',
  rotate: 0,
  scaleX: 1,
  opacity: 1,
  shade: 0,
};

const FLIGHT_PATH: Record<
  ReviewResult,
  (from: Release) => Pick<Pose, 'x' | 'y' | 'rotate'>
> = {
  got_it: ({ y }) => ({ x: '150%', y: px(y), rotate: FLIGHT_TILT }),
  review: ({ y }) => ({ x: '-150%', y: px(y), rotate: -FLIGHT_TILT }),
  skip: ({ x, rotate }) => ({
    x: px(x),
    y: '-150%',
    rotate: rotate < 0 ? -SKIP_TILT : SKIP_TILT,
  }),
};

export function poseOf(slot: DeckSlot, scene: Scene): Pose {
  const { drag, lean, returning, isReduced } = scene;
  const progress = isReduced ? 0 : (lean?.strength ?? 0);
  const tilt = isReduced ? 0 : stackLeanOf(scene) * STACK_SHARE;
  switch (slot.role) {
    case 'flying':
      return flightPoseOf(slot.flight, isReduced);
    case 'top':
      if (returning?.position === slot.card.position) {
        return flightPoseOf(returning, isReduced);
      }
      return drag
        ? { ...REST, x: px(drag.x), y: px(drag.y), rotate: dragTilt(scene) }
        : peekPose(0, tilt);
    case 'next':
      return peekPose(1 - progress, tilt);
    case 'blank':
      return peekPose(2 - progress, tilt / 2);
  }
}

export function flightPoseOf(flight: Flight, isReduced: boolean): Pose {
  const { result, from } = flight;
  const path = isReduced
    ? { x: px(from.x), y: px(from.y), rotate: 0 }
    : FLIGHT_PATH[result](from);
  return { ...REST, ...path, opacity: 0 };
}

export function cssOf({ x, y, rotate, scaleX, opacity }: Pose) {
  return {
    translate: `${x} ${y}`,
    rotate: `${String(rotate)}deg`,
    scale: `${String(scaleX)} 1`,
    opacity,
  };
}

function stackLeanOf({ lean, flights }: Scene) {
  if (lean) return lean.rotate;
  const flight = flights.at(-1);
  return flight
    ? FLIGHT_PATH[flight.result](flight.from).rotate / FLIGHT_TO_STACK
    : 0;
}

function dragTilt({ lean, isReduced }: Scene) {
  return isReduced ? 0 : (lean?.rotate ?? 0);
}

function peekPose(depth: number, rotate: number): Pose {
  return {
    x: '0px',
    y: `${String(depth * PEEK_STEP_REM)}rem`,
    rotate,
    scaleX: 1 - depth * PEEK_NARROWING,
    opacity: 1 - Math.max(depth - 1, 0) * DEEP_FADE,
    shade: Math.min(depth, 1),
  };
}

function px(value: number) {
  return `${String(value)}px`;
}
