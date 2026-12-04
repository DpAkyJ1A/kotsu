import { describe, expect, test } from 'vitest';

import { tokenActivity } from './token-activity';

const NOW = new Date('2026-12-04T12:00:00Z');

describe('tokenActivity', () => {
  test('is never for a token nobody has used', () => {
    expect(tokenActivity(null, NOW)).toBe('never');
  });

  test.each([
    ['a minute ago', '2026-12-04T11:59:00Z'],
    ['just under a week ago', '2026-11-27T12:00:01Z'],
  ])('is recent for a token used %s', (_, at) => {
    expect(tokenActivity(new Date(at), NOW)).toBe('recent');
  });

  test.each([
    ['a week ago', '2026-11-27T12:00:00Z'],
    ['months ago', '2026-08-01T09:00:00Z'],
  ])('is idle for a token last used %s', (_, at) => {
    expect(tokenActivity(new Date(at), NOW)).toBe('idle');
  });
});
