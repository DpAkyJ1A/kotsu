import { describe, expect, test } from 'vitest';

import { bearerToken } from './bearer-token';

describe('bearerToken', () => {
  test('takes the token from a bearer header', () => {
    expect(bearerToken('Bearer kotsu_abc')).toBe('kotsu_abc');
  });

  test('reads the scheme in any case', () => {
    expect(bearerToken('bearer kotsu_abc')).toBe('kotsu_abc');
  });

  test.each([
    ['no header', null],
    ['an empty header', ''],
    ['another scheme', 'Basic a290c3U6cGFzcw=='],
    ['a bare token', 'kotsu_abc'],
    ['no token after the scheme', 'Bearer '],
    ['two words after the scheme', 'Bearer kotsu_abc extra'],
  ])('finds nothing in %s', (_, header) => {
    expect(bearerToken(header)).toBeNull();
  });
});
