export type PencilShape =
  | { line: readonly [number, number, number, number] }
  | { box: readonly [number, number, number, number] }
  | { circle: readonly [number, number, number] }
  | { hatch: readonly [number, number, number] };

export type PencilDrawing = { strokes: string[]; echoes: string[] };

const HALF = 0.5;
const TENTHS = 10;
const OVERSHOOT = 2.5;
const END_WOBBLE = 1.2;
const MIDDLE_WOBBLE = 3;
const CIRCLE_WOBBLE = 2.4;
const CIRCLE_STEPS = 24;
const CIRCLE_OVERLAP_STEPS = 2;
const CIRCLE_START = -0.3;
const ECHO_SEED_SHIFT = 7;
const HATCH_INSET = 2;

export function drawInPencil(
  shapes: readonly PencilShape[],
  seed: number,
): PencilDrawing {
  return {
    strokes: shapes.flatMap(strokesOf(randomFrom(seed))),
    echoes: shapes
      .filter((shape) => !('hatch' in shape))
      .flatMap(strokesOf(randomFrom(seed + ECHO_SEED_SHIFT))),
  };
}

function strokesOf(random: () => number) {
  return (shape: PencilShape): string[] => {
    if ('line' in shape) return [wobblyLine(random, ...shape.line)];
    if ('box' in shape)
      return sidesOf(...shape.box).map((side) => wobblyLine(random, ...side));
    if ('circle' in shape) return [wobblyCircle(random, ...shape.circle)];
    return [hatching(...shape.hatch)];
  };
}

function sidesOf(x: number, y: number, width: number, height: number) {
  const right = x + width;
  const bottom = y + height;
  return [
    [x, y, right, y],
    [right, y, right, bottom],
    [right, bottom, x, bottom],
    [x, bottom, x, y],
  ] as const;
}

function wobblyLine(
  random: () => number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const along = {
    x: ((x2 - x1) / length) * OVERSHOOT,
    y: ((y2 - y1) / length) * OVERSHOOT,
  };
  const shake = (value: number, amount: number) =>
    round(value + (random() - HALF) * amount);

  return [
    'M',
    shake(x1 - along.x, END_WOBBLE),
    shake(y1 - along.y, END_WOBBLE),
    'Q',
    shake((x1 + x2) / 2, MIDDLE_WOBBLE),
    shake((y1 + y2) / 2, MIDDLE_WOBBLE),
    shake(x2 + along.x, END_WOBBLE),
    shake(y2 + along.y, END_WOBBLE),
  ].join(' ');
}

function wobblyCircle(
  random: () => number,
  cx: number,
  cy: number,
  radius: number,
) {
  const points = Array.from(
    { length: CIRCLE_STEPS + CIRCLE_OVERLAP_STEPS + 1 },
    (_, step) => {
      const angle = (step / CIRCLE_STEPS) * Math.PI * 2 + CIRCLE_START;
      const wobbled = radius + (random() - HALF) * CIRCLE_WOBBLE;
      return [
        round(cx + Math.cos(angle) * wobbled),
        round(cy + Math.sin(angle) * wobbled),
      ];
    },
  );
  return points
    .map(([x, y], step) => [step === 0 ? 'M' : 'L', x, y].join(' '))
    .join(' ');
}

function hatching(x: number, y: number, size: number) {
  const near = HATCH_INSET;
  const far = size - HATCH_INSET;
  const half = size / 2;
  return [
    ['M', x + near, y + far, 'L', x + far, y + near],
    ['M', x + near, y + half, 'L', x + half, y + near],
    ['M', x + half, y + far, 'L', x + far, y + half],
  ]
    .map((stroke) => stroke.join(' '))
    .join(' ');
}

const LCG = { multiplier: 9301, increment: 49297, modulus: 233280 };

function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * LCG.multiplier + LCG.increment) % LCG.modulus;
    return state / LCG.modulus;
  };
}

function round(value: number) {
  return Math.round(value * TENTHS) / TENTHS;
}
