import type { Locale } from 'next-intl';

import { doc } from '../markdown';

export const MATERIALS: Record<Locale, string> = {
  en: doc(
    'Places to hear and read real Spanish. Add your own as you find them.',
    '## Listening',
    '- [Dreaming Spanish](https://www.dreamingspanish.com): videos sorted by level, from complete beginner up, and a [YouTube channel](https://www.youtube.com/@DreamingSpanish)\n- [Coffee Break Spanish](https://coffeebreaklanguages.com/coffeebreakspanish/): a podcast that walks through the language step by step\n- [Easy Spanish](https://www.youtube.com/@EasySpanish): street interviews with subtitles in Spanish and English\n- [Español con Juan](https://www.youtube.com/@EspanolconJuan): a teacher who explains grammar with humour, all in Spanish\n- [Radio Ambulante](https://www.radioambulante.org): stories from Latin America, for when you reach B1',
    '## Words',
    '- [SpanishDict](https://www.spanishdict.com): a dictionary, every verb conjugated, and examples\n- [Diccionario de la lengua española](https://dle.rae.es): the dictionary of the Real Academia Española\n- [Forvo](https://forvo.com): how native speakers say a word',
  ),
  ru: doc(
    'Где слушать и читать живой испанский. Дописывай сюда то, что найдёшь сам.',
    '## Слушать',
    '- [Dreaming Spanish](https://www.dreamingspanish.com): видео по уровням, с самого нуля, и [канал на YouTube](https://www.youtube.com/@DreamingSpanish)\n- [Coffee Break Spanish](https://coffeebreaklanguages.com/coffeebreakspanish/): подкаст, шаг за шагом по языку (объясняют по-английски)\n- [Easy Spanish](https://www.youtube.com/@EasySpanish): уличные интервью с субтитрами на испанском и английском\n- [Español con Juan](https://www.youtube.com/@EspanolconJuan): учитель с юмором объясняет грамматику, всё по-испански\n- [Radio Ambulante](https://www.radioambulante.org): истории из Латинской Америки, когда дойдёшь до B1',
    '## Слова',
    '- [SpanishDict](https://www.spanishdict.com): словарь, спряжение любого глагола и примеры\n- [Diccionario de la lengua española](https://dle.rae.es): словарь Королевской академии испанского языка\n- [Forvo](https://forvo.com): как слово произносят носители',
  ),
};
