import type { ReviewResult } from '@/lib/review-results';

export type Offset = { x: number; y: number };

export type Size = { width: number; height: number };

export type Drag = Offset & { size: Size; grabbedRight: boolean };

export type Sample = Offset & { at: number };

export type Leaning = { result: ReviewResult; strength: number };

export type Lean = Leaning & { rotate: number };

export type Release = Offset & { rotate: number };

export const AT_REST: Release = { x: 0, y: 0, rotate: 0 };

const DEAD_ZONE = 8;
const SIDEWAYS_SHARE = 0.3;
const SIDEWAYS_MAX = 140;
const UP_SHARE = 0.2;
const UP_MAX = 120;
const FLICK_DISTANCE = 24;
const FLICK_SPEED = 0.5;
const VELOCITY_WINDOW_MS = 100;
const TILT_AT_DISTANCE = 8;
const TILT_MAX = 15;
const UP_TILT = 3;

const ALONG: Record<ReviewResult, (offset: Offset) => number> = {
  got_it: ({ x }) => x,
  review: ({ x }) => -x,
  skip: ({ y }) => -y,
};

export function hasMoved({ x, y }: Offset) {
  return Math.hypot(x, y) >= DEAD_ZONE;
}

export function distanceToDecide({ width, height }: Size) {
  return {
    sideways: Math.min(width * SIDEWAYS_SHARE, SIDEWAYS_MAX),
    up: Math.min(height * UP_SHARE, UP_MAX),
  };
}

export function leanOf(drag: Drag): Lean | null {
  const result = directionOf(drag);
  if (!result) return null;
  const travelled = ALONG[result](drag) / distanceFor(result, drag.size);
  return { result, strength: Math.min(travelled, 1), rotate: tiltOf(drag) };
}

export function swipeResultOf(
  drag: Drag,
  velocity: Offset,
): ReviewResult | null {
  const result = directionOf(drag);
  if (!result) return null;
  const travelled = ALONG[result](drag);
  const isFar = travelled >= distanceFor(result, drag.size);
  const isFlick =
    travelled >= FLICK_DISTANCE && ALONG[result](velocity) >= FLICK_SPEED;
  return isFar || isFlick ? result : null;
}

export function releaseOf(drag: Drag): Release {
  return { x: drag.x, y: drag.y, rotate: tiltOf(drag) };
}

export function withSample(samples: Sample[], sample: Sample) {
  return [
    ...samples.filter(({ at }) => sample.at - at <= VELOCITY_WINDOW_MS),
    sample,
  ];
}

export function velocityOf(samples: Sample[]): Offset {
  const first = samples.at(0);
  const last = samples.at(-1);
  if (!first || !last || last.at <= first.at) return { x: 0, y: 0 };
  const time = last.at - first.at;
  return { x: (last.x - first.x) / time, y: (last.y - first.y) / time };
}

function directionOf({ x, y }: Offset): ReviewResult | null {
  if (-y > Math.abs(x)) return 'skip';
  if (x > 0) return 'got_it';
  if (x < 0) return 'review';
  return null;
}

function distanceFor(result: ReviewResult, size: Size) {
  const { sideways, up } = distanceToDecide(size);
  return result === 'skip' ? up : sideways;
}

function tiltOf({ x, y, size, grabbedRight }: Drag) {
  const { sideways, up } = distanceToDecide(size);
  const sidewaysTilt = (x / sideways) * TILT_AT_DISTANCE;
  const upTilt = Math.min(Math.max(-y, 0) / up, 1) * UP_TILT;
  return (
    Math.max(-TILT_MAX, Math.min(sidewaysTilt, TILT_MAX)) +
    (grabbedRight ? upTilt : -upTilt)
  );
}
