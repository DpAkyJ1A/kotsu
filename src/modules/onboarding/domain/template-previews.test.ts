import { describe, expect, test } from 'vitest';

import { templatePreviewsIn } from './template-previews';

describe('templatePreviewsIn', () => {
  test.for(['language', 'course', 'jobSearch'] as const)(
    'the %s template comes with docs and cards',
    (id) => {
      const { docs, cards } = templatePreviewsIn('en')[id];

      expect(docs).toBeGreaterThan(0);
      expect(cards).toBeGreaterThan(0);
    },
  );

  test('a blank start has nothing in it', () => {
    expect(templatePreviewsIn('en').blank).toEqual({
      shelves: [],
      docs: 0,
      cards: 0,
    });
  });

  test('counts the same docs and cards in Russian as in English', () => {
    const counts = (locale: 'en' | 'ru') =>
      Object.values(templatePreviewsIn(locale)).map(({ docs, cards }) => ({
        docs,
        cards,
      }));

    expect(counts('ru')).toEqual(counts('en'));
  });
});
