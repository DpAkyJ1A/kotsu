import { describe, expect, test } from 'vitest';

import { drawInPencil } from './pencil';

const NUMBER = /-?\d+(\.\d+)?/g;

function numbersIn(path: string) {
  return (path.match(NUMBER) ?? []).map(Number);
}

describe('drawInPencil', () => {
  test('draws the same strokes for the same seed', () => {
    const shapes = [
      { box: [4, 4, 200, 120] },
      { circle: [75, 75, 60] },
    ] as const;

    expect(drawInPencil(shapes, 3)).toEqual(drawInPencil(shapes, 3));
    expect(drawInPencil(shapes, 3)).not.toEqual(drawInPencil(shapes, 4));
  });

  test('a box is four strokes, one per side, and each is gone over twice', () => {
    const { strokes, echoes } = drawInPencil([{ box: [0, 0, 100, 50] }], 1);

    expect(strokes).toHaveLength(4);
    expect(echoes).toHaveLength(4);
  });

  test('a line starts and ends a little past its points, but never far from them', () => {
    const [stroke] = drawInPencil([{ line: [10, 20, 110, 20] }], 5).strokes;
    const [x1, y1, , , x2, y2] = numbersIn(stroke ?? '');

    expect(x1).toBeLessThan(10);
    expect(x1).toBeGreaterThan(6);
    expect(x2).toBeGreaterThan(110);
    expect(x2).toBeLessThan(114);
    expect(Math.abs((y1 ?? 0) - 20)).toBeLessThanOrEqual(1);
    expect(Math.abs((y2 ?? 0) - 20)).toBeLessThanOrEqual(1);
  });

  test('hatching is drawn once, without an echo', () => {
    const { strokes, echoes } = drawInPencil([{ hatch: [0, 0, 20] }], 1);

    expect(strokes).toHaveLength(1);
    expect(echoes).toHaveLength(0);
  });
});
