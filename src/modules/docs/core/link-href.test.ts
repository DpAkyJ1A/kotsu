import { describe, expect, test } from 'vitest';

import { isLinkHref, linkHrefFrom, shownAddress } from './link-href';

const ORIGIN = 'https://kotsu.app';
const ID = '0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f';
const BLOCK = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';

describe('isLinkHref', () => {
  test.each([
    ['a doc', `/docs/${ID}`],
    ['a block in a doc', `/docs/${ID}#${BLOCK}`],
    ['a phrase in a doc', `/docs/${ID}#${BLOCK}~los%20verbos`],
    ['a web page', 'https://www.rae.es/conjugar'],
    ['a plain http page', 'http://example.com'],
    ['an email address', 'mailto:teacher@example.com'],
  ])('takes %s', (_, href) => {
    expect(isLinkHref(href)).toBe(true);
  });

  test.each([
    ['a script', 'javascript:alert(1)'],
    ['a script in capitals', 'JavaScript:alert(1)'],
    ['data', 'data:text/html,<p>hola</p>'],
    ['a file on the computer', 'file:///etc/hosts'],
    ['another page of the app', '/shelves'],
    ['a path that only looks like a doc', '/docs/spanish'],
    ['a doc with a place that is not a block', `/docs/${ID}#intro`],
    ['an address without a host', 'https://'],
    ['words', 'spanish verbs'],
  ])('refuses %s', (_, href) => {
    expect(isLinkHref(href)).toBe(false);
  });
});

describe('linkHrefFrom', () => {
  test.each([
    [
      'an address as it is',
      'https://www.rae.es/conjugar',
      'https://www.rae.es/conjugar',
    ],
    ['a bare domain, over https', 'rae.es', 'https://rae.es/'],
    [
      'a bare domain with a path',
      'rae.es/conjugar?v=ser',
      'https://rae.es/conjugar?v=ser',
    ],
    [
      'an email address',
      'mailto:teacher@example.com',
      'mailto:teacher@example.com',
    ],
    ['the spaces around it trimmed', '  rae.es  ', 'https://rae.es/'],
    ['a doc of this app, as its path', `${ORIGIN}/docs/${ID}`, `/docs/${ID}`],
    ['the path of a doc', `/docs/${ID}`, `/docs/${ID}`],
    [
      'a block in a doc of this app, as its path',
      `${ORIGIN}/docs/${ID}#${BLOCK}`,
      `/docs/${ID}#${BLOCK}`,
    ],
    [
      'a phrase in a doc of this app, as its path, the phrase encoded once',
      `${ORIGIN}/docs/${ID}#${BLOCK}~los%20verbos`,
      `/docs/${ID}#${BLOCK}~los%20verbos`,
    ],
    [
      'a doc of this app with another kind of hash, as an address',
      `${ORIGIN}/docs/${ID}#intro`,
      `${ORIGIN}/docs/${ID}#intro`,
    ],
    [
      'another page of this app, as an address',
      `${ORIGIN}/shelves`,
      `${ORIGIN}/shelves`,
    ],
    [
      'a doc address on another site, as an address',
      `https://example.com/docs/${ID}`,
      `https://example.com/docs/${ID}`,
    ],
  ])('gives %s', (_, typed, href) => {
    expect(linkHrefFrom(typed, ORIGIN)).toBe(href);
  });

  test.each([
    ['a word', 'spanish'],
    ['words', 'spanish verbs'],
    ['an address with a space in it', 'rae.es/con jugar'],
    ['a script', 'javascript:alert(1)'],
    ['a name with no domain', 'localhost:3000'],
    ['nothing', '   '],
  ])('gives nothing for %s', (_, typed) => {
    expect(linkHrefFrom(typed, ORIGIN)).toBeNull();
  });
});

describe('shownAddress', () => {
  test.each([
    ['https://www.rae.es/', 'www.rae.es'],
    ['https://www.rae.es/conjugar?v=ser', 'www.rae.es/conjugar?v=ser'],
    ['http://example.com/a/', 'example.com/a'],
    ['mailto:teacher@example.com', 'teacher@example.com'],
  ])('shows %s as %s', (href, shown) => {
    expect(shownAddress(href)).toBe(shown);
  });
});
