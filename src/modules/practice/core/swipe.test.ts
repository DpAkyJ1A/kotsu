import { describe, expect, test } from 'vitest';

import {
  type Drag,
  hasMoved,
  leanOf,
  releaseOf,
  type Sample,
  type Size,
  swipeResultOf,
  velocityOf,
  withSample,
} from './swipe';

const PHONE_CARD: Size = { width: 400, height: 500 };
const WIDE_CARD: Size = { width: 544, height: 360 };
const STILL = { x: 0, y: 0 };

function drag(x: number, y: number, size = PHONE_CARD, grabbedRight = true) {
  return { x, y, size, grabbedRight } satisfies Drag;
}

describe('hasMoved', () => {
  test('a press becomes a drag only after 8 px, so a tap still turns the card', () => {
    expect(hasMoved({ x: 5, y: 5 })).toBe(false);
    expect(hasMoved({ x: 6, y: 6 })).toBe(true);
    expect(hasMoved({ x: 0, y: -8 })).toBe(true);
  });
});

describe('swipeResultOf', () => {
  test('a card dragged far enough right is got it, left is review, up is skip', () => {
    expect(swipeResultOf(drag(120, 10), STILL)).toBe('got_it');
    expect(swipeResultOf(drag(-120, -20), STILL)).toBe('review');
    expect(swipeResultOf(drag(15, -100), STILL)).toBe('skip');
  });

  test('a card let go short of the distance, or pulled down, springs back', () => {
    expect(swipeResultOf(drag(119, 0), STILL)).toBeNull();
    expect(swipeResultOf(drag(0, -99), STILL)).toBeNull();
    expect(swipeResultOf(drag(20, 300), STILL)).toBeNull();
  });

  test('the distance is a share of the card, at most 140 px across a wide one', () => {
    expect(swipeResultOf(drag(139, 0, WIDE_CARD), STILL)).toBeNull();
    expect(swipeResultOf(drag(140, 0, WIDE_CARD), STILL)).toBe('got_it');
    expect(swipeResultOf(drag(0, -71, WIDE_CARD), STILL)).toBeNull();
    expect(swipeResultOf(drag(0, -72, WIDE_CARD), STILL)).toBe('skip');
  });

  test('a quick flick the way the card went decides after 24 px', () => {
    expect(swipeResultOf(drag(30, 0), { x: 0.8, y: 0 })).toBe('got_it');
    expect(swipeResultOf(drag(0, -30), { x: 0, y: -0.8 })).toBe('skip');
    expect(swipeResultOf(drag(30, 0), { x: -0.8, y: 0 })).toBeNull();
    expect(swipeResultOf(drag(20, 0), { x: 0.8, y: 0 })).toBeNull();
    expect(swipeResultOf(drag(30, 0), { x: 0.3, y: 0 })).toBeNull();
  });

  test('up wins only when the card went up more than sideways', () => {
    expect(swipeResultOf(drag(130, -110), STILL)).toBe('got_it');
    expect(swipeResultOf(drag(-100, -110), STILL)).toBe('skip');
  });
});

describe('leanOf', () => {
  test('leans the way the card goes, up to full strength at the distance', () => {
    expect(leanOf(drag(0, 0))).toBeNull();
    expect(leanOf(drag(60, 0))).toEqual({
      result: 'got_it',
      strength: 0.5,
      rotate: 4,
    });
    expect(leanOf(drag(-300, 0))).toMatchObject({
      result: 'review',
      strength: 1,
    });
    expect(leanOf(drag(0, -50))).toMatchObject({
      result: 'skip',
      strength: 0.5,
    });
  });

  test('tilts the card 8° at the distance and never past 15°', () => {
    expect(leanOf(drag(120, 0))?.rotate).toBe(8);
    expect(leanOf(drag(-120, 0))?.rotate).toBe(-8);
    expect(leanOf(drag(1000, 0))?.rotate).toBe(15);
  });

  test('tilts a card pulled up by 3° toward the side it is held by', () => {
    expect(leanOf(drag(0, -100))?.rotate).toBe(3);
    expect(leanOf(drag(0, -100, PHONE_CARD, false))?.rotate).toBe(-3);
    expect(leanOf(drag(0, -500))?.rotate).toBe(3);
  });
});

describe('releaseOf', () => {
  test('keeps where the card was let go and how far it was tilted', () => {
    expect(releaseOf(drag(120, 20))).toEqual({ x: 120, y: 20, rotate: 8 });
  });
});

describe('velocityOf', () => {
  test('measures the last tenth of a second of the drag', () => {
    const samples = [
      { x: 0, y: 0, at: 0 },
      { x: 10, y: 0, at: 50 },
      { x: 60, y: -20, at: 100 },
      { x: 100, y: -20, at: 150 },
    ].reduce<Sample[]>(withSample, []);

    expect(velocityOf(samples)).toEqual({ x: 0.9, y: -0.2 });
  });

  test('is still for a card held in place before it was let go', () => {
    const samples = [
      { x: 0, y: 0, at: 0 },
      { x: 80, y: 0, at: 40 },
      { x: 80, y: 0, at: 400 },
    ].reduce<Sample[]>(withSample, []);

    expect(velocityOf(samples)).toEqual({ x: 0, y: 0 });
  });
});
