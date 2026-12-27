import { describe, expect, test } from 'vitest';

import { accessOf, scopesWithAccess, scopesWithin } from './oauth-scopes';

const EVERYTHING = ['kotsu:read', 'kotsu:write', 'offline_access'];

describe('accessOf', () => {
  test('the write scope means read and write', () => {
    expect(accessOf(EVERYTHING)).toBe('read_write');
  });

  test('without the write scope it only reads', () => {
    expect(accessOf(['kotsu:read', 'offline_access'])).toBe('read');
  });

  test('without the read scope there is no access, even with the write one', () => {
    expect(accessOf(['kotsu:write', 'offline_access'])).toBeNull();
    expect(accessOf([])).toBeNull();
  });
});

describe('scopesWithin', () => {
  test('read and write keeps everything that was asked for', () => {
    expect(scopesWithin('read_write', EVERYTHING)).toEqual(EVERYTHING);
  });

  test('read only drops the write scope and keeps the rest', () => {
    expect(scopesWithin('read', EVERYTHING)).toEqual([
      'kotsu:read',
      'offline_access',
    ]);
  });

  test('never adds a scope that was not asked for', () => {
    expect(scopesWithin('read_write', ['kotsu:read'])).toEqual(['kotsu:read']);
  });
});

describe('scopesWithAccess', () => {
  test('read only drops the write scope and keeps the rest', () => {
    expect(scopesWithAccess('read', EVERYTHING)).toEqual([
      'kotsu:read',
      'offline_access',
    ]);
  });

  test('read and write adds the write scope once', () => {
    const reading = ['kotsu:read', 'offline_access'];
    const writing = scopesWithAccess('read_write', reading);

    expect(writing).toEqual(['kotsu:read', 'offline_access', 'kotsu:write']);
    expect(scopesWithAccess('read_write', writing)).toEqual(writing);
  });
});
