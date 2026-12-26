import { describe, expect, test } from 'vitest';

import { accessOptions, isThisComputer } from './connect-request';

describe('isThisComputer', () => {
  test.for(['localhost:3118', 'localhost', '127.0.0.1:52011', '[::1]:8080'])(
    '%s is an app on this computer',
    (host) => {
      expect(isThisComputer(host)).toBe(true);
    },
  );

  test.for(['claude.ai', 'localhost.evil.example', '127.0.0.1.evil.example'])(
    '%s is a site',
    (host) => {
      expect(isThisComputer(host)).toBe(false);
    },
  );
});

describe('accessOptions', () => {
  test('an assistant that asks to write can be given less', () => {
    expect(accessOptions('read_write')).toEqual(['read', 'read_write']);
  });

  test('an assistant that asks only to read is never offered more', () => {
    expect(accessOptions('read')).toEqual(['read']);
  });
});
