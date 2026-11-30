import { describe, expect, test } from 'vitest';

import type { Offset } from './swipe';
import { WHEEL_IDLE, type WheelGesture, wheelStep } from './trackpad';

const DISTANCE = 140;

function wheel(deltas: Offset[], from: WheelGesture = WHEEL_IDLE) {
  return deltas.map((delta) => {
    const step = wheelStep(from, delta, DISTANCE);
    from = step.gesture;
    return step;
  });
}

describe('wheelStep', () => {
  test('a scroll that starts up or down stays a scroll to its end', () => {
    const [first, sideways] = wheel([
      { x: 2, y: 30 },
      { x: 80, y: 0 },
    ]);

    expect(first).toMatchObject({ isOurs: false, swiped: null });
    expect(sideways).toMatchObject({ isOurs: false, swiped: null });
  });

  test('a sideways swipe moves the card the way the page would scroll, and keeps to that axis', () => {
    const [first, second] = wheel([
      { x: -40, y: 3 },
      { x: 10, y: 20 },
    ]);

    expect(first).toEqual({
      gesture: { phase: 'following', x: 40 },
      isOurs: true,
      swiped: null,
    });
    expect(second?.gesture).toEqual({ phase: 'following', x: 30 });
  });

  test('decides once the card has gone the distance, then takes the rest of the swing', () => {
    const right = wheel([
      { x: -80, y: 0 },
      { x: -70, y: 0 },
      { x: -30, y: 0 },
    ]);
    const left = wheel([
      { x: 100, y: 0 },
      { x: 50, y: 0 },
    ]);

    expect(right[1]).toEqual({
      gesture: { phase: 'spent' },
      isOurs: true,
      swiped: { result: 'got_it', x: 150 },
    });
    expect(right[2]).toEqual({
      gesture: { phase: 'spent' },
      isOurs: true,
      swiped: null,
    });
    expect(left[1]?.swiped).toEqual({ result: 'review', x: -150 });
  });
});
