import { describe, expect, test } from 'vitest';

import { looksLikeToken, tokenTag } from './api-token';

const RANDOM_PART = 'aZ09'.repeat(10) + 'xyz';

describe('looksLikeToken', () => {
  test('accepts kotsu_ followed by 43 base62 characters', () => {
    expect(looksLikeToken(`kotsu_${RANDOM_PART}`)).toBe(true);
  });

  test.each([
    ['another start', `kotsx_${RANDOM_PART}`],
    ['one character short', `kotsu_${RANDOM_PART.slice(1)}`],
    ['one character long', `kotsu_${RANDOM_PART}a`],
    ['a character outside base62', `kotsu_${RANDOM_PART.slice(1)}-`],
    ['a trailing space', `kotsu_${RANDOM_PART} `],
    ['the bearer word', `Bearer kotsu_${RANDOM_PART}`],
  ])('refuses %s', (_, raw) => {
    expect(looksLikeToken(raw)).toBe(false);
  });
});

describe('tokenTag', () => {
  test('keeps the random part of the prefix, without the kotsu_ every token starts with', () => {
    expect(tokenTag('kotsu_no0PxY')).toBe('no0PxY…');
  });
});
