import type { Locale } from 'next-intl';

import { card, doc } from '../markdown';

export const ASSIGNMENT: Record<Locale, string> = {
  en: doc(
    'Build a small map out of noise. Any language that can draw pixels will do: a canvas in the browser is enough.',
    '## Steps',
    '- [ ] Draw a 256 × 256 image where the brightness of each pixel is the noise at (x · 0.02, y · 0.02)\n- [ ] Colour it by height: water below −0.2, then sand, grass, rock, and snow on top\n- [ ] Add four octaves and compare with one\n- [ ] Change the seed: the map should change but keep its character\n- [ ] Bonus: move through the noise over time to animate it',
    '## When it goes wrong',
    card(
      'The whole image is one flat colour',
      'You are reading the noise at whole numbers, where it is always 0. Multiply the coordinates by a small scale, such as 0.02.',
    ),
    card(
      'The map is made of square blocks',
      'The corners are blended in a straight line. Run t through the fade curve before blending.',
    ),
    card(
      'Every run draws the same map',
      'The gradients come from a fixed table. Shuffle the table from a seed to get a new map.',
    ),
  ),
  ru: doc(
    'Собери небольшую карту из шума. Подойдёт любой язык, который умеет рисовать пиксели: хватит и canvas в браузере.',
    '## Шаги',
    '- [ ] Нарисуй картинку 256 × 256, где яркость каждого пикселя — шум в точке (x · 0,02, y · 0,02)\n- [ ] Раскрась по высоте: ниже −0,2 вода, дальше песок, трава, скалы и снег наверху\n- [ ] Добавь четыре октавы и сравни с одной\n- [ ] Поменяй seed: карта должна измениться, но сохранить характер\n- [ ] Бонус: двигайся по шуму со временем, чтобы карта ожила',
    '## Если что-то не так',
    card(
      'Вся картинка одного цвета',
      'Ты берёшь шум в целых точках, где он всегда 0. Умножь координаты на маленький масштаб, например 0,02.',
    ),
    card(
      'Карта из квадратных блоков',
      'Углы смешиваются по прямой. Пропусти t через кривую сглаживания перед смешиванием.',
    ),
    card(
      'Каждый запуск рисует одну и ту же карту',
      'Градиенты берутся из фиксированной таблицы. Перемешай таблицу по seed, и карта будет новой.',
    ),
  ),
};
