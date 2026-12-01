import type { Locale } from 'next-intl';

import { card, doc } from '../markdown';

type Translation = readonly [spanish: string, english: string, russian: string];

type TranslationSection = {
  heading: Readonly<Record<Locale, string>>;
  cards: readonly Translation[];
};

export type TranslationCards = {
  intro: Readonly<Record<Locale, string>>;
  sections: readonly TranslationSection[];
};

export function translationDoc(
  { intro, sections }: TranslationCards,
  locale: Locale,
) {
  return doc(
    intro[locale],
    ...sections.flatMap(({ heading, cards }) => [
      `## ${heading[locale]}`,
      ...cards.map(([spanish, english, russian]) =>
        card(spanish, { en: english, ru: russian }[locale]),
      ),
    ]),
  );
}
