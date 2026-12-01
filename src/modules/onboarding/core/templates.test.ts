import { describe, expect, test } from 'vitest';

import { type Template, TEMPLATE_IDS } from './template';
import { templatesIn } from './templates';
import { PHRASES } from './templates/language/phrases';
import type { TranslationCards } from './templates/language/translation-doc';
import { WORDS_A1_1 } from './templates/language/words-a1-1';
import { WORDS_A1_2 } from './templates/language/words-a1-2';
import { WORDS_A2_1 } from './templates/language/words-a2-1';
import { WORDS_A2_2 } from './templates/language/words-a2-2';
import { WORDS_B1 } from './templates/language/words-b1';

const VOCABULARY = [WORDS_A1_1, WORDS_A1_2, WORDS_A2_1, WORDS_A2_2, WORDS_B1];

function cardsIn(markdown: string) {
  return markdown.split('<details>').length - 1;
}

function shapeOf({ shelves }: Template) {
  return shelves.map(({ docs }) =>
    docs.map(({ markdown }) => cardsIn(markdown)),
  );
}

function wordsOf({ sections }: TranslationCards) {
  return sections.flatMap(({ cards }) => cards);
}

function spanishOf(...docs: TranslationCards[]) {
  return docs.flatMap(wordsOf).map(([spanish]) => spanish);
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
    { docs: 'the Vocabulary shelf', cards: VOCABULARY },
    { docs: 'Conversation phrases', cards: [PHRASES] },
  ])('no Spanish in $docs is asked twice', ({ cards }) => {
    const spanish = spanishOf(...cards);

    expect(new Set(spanish).size).toBe(spanish.length);
  });

  test('every word on the Vocabulary shelf has an English and a Russian answer', () => {
    const words = VOCABULARY.flatMap(wordsOf);

    for (const [spanish, english, russian] of words) {
      expect(english.trim(), spanish).not.toBe('');
      expect(russian.trim(), spanish).not.toBe('');
    }
  });
});
