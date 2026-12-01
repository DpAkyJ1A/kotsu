import { describe, expect, test } from 'vitest';

import { translationDoc } from './translation-doc';

const GREETINGS = {
  intro: { en: 'Say hello.', ru: 'Поздоровайся.' },
  sections: [
    {
      heading: { en: 'Greetings', ru: 'Приветствия' },
      cards: [['hola', 'hello', 'привет']],
    },
  ],
} as const;

describe('translationDoc', () => {
  test('asks the Spanish and answers in English for an English interface', () => {
    expect(translationDoc(GREETINGS, 'en')).toBe(
      'Say hello.\n\n## Greetings\n\n<details>\n<summary>hola</summary>\n\nhello\n\n</details>\n',
    );
  });

  test('answers in Russian, under Russian headings, for a Russian interface', () => {
    expect(translationDoc(GREETINGS, 'ru')).toBe(
      'Поздоровайся.\n\n## Приветствия\n\n<details>\n<summary>hola</summary>\n\nпривет\n\n</details>\n',
    );
  });
});
