import { describe, expect, test } from 'vitest';

import { isThisComputer } from './connect-request';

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
