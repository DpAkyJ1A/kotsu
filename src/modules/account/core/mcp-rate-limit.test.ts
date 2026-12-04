import { describe, expect, test } from 'vitest';

import { rateWindowStart, secondsUntilNextWindow } from './mcp-rate-limit';

describe('rateWindowStart', () => {
  test('is the start of the minute', () => {
    expect(rateWindowStart(new Date('2026-12-04T10:15:42.250Z'))).toEqual(
      new Date('2026-12-04T10:15:00Z'),
    );
  });

  test('keeps a time already on the minute', () => {
    expect(rateWindowStart(new Date('2026-12-04T10:15:00Z'))).toEqual(
      new Date('2026-12-04T10:15:00Z'),
    );
  });
});

describe('secondsUntilNextWindow', () => {
  test.each([
    ['2026-12-04T10:15:00.000Z', 60],
    ['2026-12-04T10:15:42.000Z', 18],
    ['2026-12-04T10:15:42.250Z', 18],
    ['2026-12-04T10:15:59.900Z', 1],
  ])('at %s answers %i', (now, seconds) => {
    expect(secondsUntilNextWindow(new Date(now))).toBe(seconds);
  });
});
