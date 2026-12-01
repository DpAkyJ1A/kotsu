import { describe, expect, test } from 'vitest';

import { type Template, TEMPLATE_IDS } from './template';
import { templatesIn } from './templates';
import { PHRASES } from './templates/language/phrases';
import type { TranslationCards } from './templates/language/translation-doc';
import { WORDS_A1_1 } from './templates/language/words-a1-1';

function cardsIn(markdown: string) {
  return markdown.split('<details>').length - 1;
}

function shapeOf({ shelves }: Template) {
  return shelves.map(({ docs }) =>
    docs.map(({ markdown }) => cardsIn(markdown)),
  );
}

function spanishOf({ sections }: TranslationCards) {
  return sections.flatMap(({ cards }) => cards.map(([spanish]) => spanish));
}

describe('templatesIn', () => {
  test.for(TEMPLATE_IDS)(
    'the %s template has the same shelves, docs and cards in English and Russian',
    (id) => {
      expect(shapeOf(templatesIn('ru')[id])).toEqual(
        shapeOf(templatesIn('en')[id]),
      );
    },
  );

  test.for(['en', 'ru'] as const)(
    'every doc in %s has a title and cards or text',
    (locale) => {
      const docs = Object.values(templatesIn(locale)).flatMap(({ shelves }) =>
        shelves.flatMap((shelf) => shelf.docs),
      );

      for (const { title, markdown } of docs) {
        expect(title.trim()).not.toBe('');
        expect(markdown.trim()).not.toBe('');
      }
    },
  );

  test.for([
    { doc: 'Words A1 · 1', cards: WORDS_A1_1 },
    { doc: 'Conversation phrases', cards: PHRASES },
  ])('no Spanish in $doc is asked twice', ({ cards }) => {
    const spanish = spanishOf(cards);

    expect(new Set(spanish).size).toBe(spanish.length);
  });
});
