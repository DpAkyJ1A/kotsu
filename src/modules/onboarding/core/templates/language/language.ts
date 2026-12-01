import type { Locale } from 'next-intl';

import type { Template } from '../../template';
import { GRAMMAR } from './grammar';
import { MATERIALS } from './materials';
import { PHRASES } from './phrases';
import { SHORT_READING } from './reading';
import { translationDoc } from './translation-doc';
import { WORDS_A1_1 } from './words-a1-1';

const NAMES = {
  en: {
    vocabulary: 'Vocabulary',
    wordsA1One: 'Words A1 · 1',
    grammar: 'Grammar',
    grammarBasics: 'Grammar basics A1–A2',
    reading: 'Reading & listening',
    shortReading: 'Short reading A2',
    materials: 'Materials',
    speaking: 'Speaking',
    phrases: 'Conversation phrases',
  },
  ru: {
    vocabulary: 'Слова',
    wordsA1One: 'Слова A1 · 1',
    grammar: 'Грамматика',
    grammarBasics: 'Основы грамматики A1–A2',
    reading: 'Чтение и аудирование',
    shortReading: 'Короткий текст A2',
    materials: 'Материалы',
    speaking: 'Разговор',
    phrases: 'Фразы для разговора',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function languageTemplate(locale: Locale): Template {
  const names = NAMES[locale];
  return {
    shelves: [
      {
        name: names.vocabulary,
        docs: [
          {
            title: names.wordsA1One,
            markdown: translationDoc(WORDS_A1_1, locale),
          },
        ],
      },
      {
        name: names.grammar,
        docs: [{ title: names.grammarBasics, markdown: GRAMMAR[locale] }],
      },
      {
        name: names.reading,
        docs: [
          {
            title: names.shortReading,
            markdown: translationDoc(SHORT_READING, locale),
          },
          { title: names.materials, markdown: MATERIALS[locale] },
        ],
      },
      {
        name: names.speaking,
        docs: [
          { title: names.phrases, markdown: translationDoc(PHRASES, locale) },
        ],
      },
    ],
  };
}
