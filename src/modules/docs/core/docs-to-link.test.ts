import { expect, test } from 'vitest';

import { docsToLinkTo } from './docs-to-link';

const SPANISH = 'shelf-spanish';
const GUITAR = 'shelf-guitar';

function place(id: string, title: string, shelfId: string) {
  return { doc: { id, title, shelfId } };
}

const PLACES = [
  place('chords', 'Open chords', GUITAR),
  place('verbs', 'Irregular verbs', SPANISH),
  place('ser', 'Ser and estar', SPANISH),
  place('strumming', 'Strumming verbs?', GUITAR),
];

const HERE = { docId: 'ser', shelfId: SPANISH };

function idsOf(places: { doc: { id: string } }[]) {
  return places.map(({ doc }) => doc.id);
}

test('with nothing typed, gives the docs of this shelf first, then the others in their order, and never this doc', () => {
  expect(idsOf(docsToLinkTo(PLACES, '', HERE))).toEqual([
    'verbs',
    'chords',
    'strumming',
  ]);
});

test('keeps the docs whose title holds every word typed, in any case and order', () => {
  expect(idsOf(docsToLinkTo(PLACES, ' VERBS  irr', HERE))).toEqual(['verbs']);
  expect(idsOf(docsToLinkTo(PLACES, 'verbs', HERE))).toEqual([
    'verbs',
    'strumming',
  ]);
});

test('gives nothing when no title holds the words', () => {
  expect(docsToLinkTo(PLACES, 'https://www.rae.es', HERE)).toEqual([]);
});
