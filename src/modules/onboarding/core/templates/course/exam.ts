import type { Locale } from 'next-intl';

import { card, doc } from '../markdown';

export const EXAM_QUESTIONS: Record<Locale, string> = {
  en: doc(
    'Questions to go over before the exam. The lecture is the Perlin noise doc on the Lectures shelf.',
    card(
      'Say what Perlin noise is in one sentence.',
      'Gradient noise: a smooth random function where nearby points get similar values, built from random gradients on a grid.',
    ),
    card('Write the fade curve of improved Perlin noise.', '6t⁵ − 15t⁴ + 10t³'),
    card(
      'Why is the noise 0 at every grid point?',
      'There the arrow from the corner to the point has no length, so its dot product with the gradient is 0.',
    ),
    card(
      'What does adding octaves change?',
      'Detail: the first octave sets the big shapes, each next one adds smaller and weaker features on top.',
    ),
    card(
      'With lacunarity 2 and persistence 0.5, how does the fourth octave compare with the first?',
      'It changes 8 times faster and is 8 times weaker.',
    ),
    card(
      'Name two uses of noise besides terrain.',
      'Any two of: clouds, smoke, fire, waves, wood and marble textures, camera shake.',
    ),
    card(
      'Why did Perlin make simplex noise?',
      'Fewer straight-line artefacts, and much less work in higher dimensions: a simplex has fewer corners than a square or a cube.',
    ),
    card(
      'What is domain warping?',
      'Feeding noise into the coordinates of another noise: f(p + noise(p)). It bends the shapes into swirls, like marble or smoke.',
    ),
    card(
      'How do you make a noise texture tile without seams?',
      'Make the gradients repeat with the size of the tile: wrap the grid coordinates with modulo before looking them up.',
    ),
  ),
  ru: doc(
    'Вопросы, которые стоит пройти перед экзаменом. Лекция — док «Шум Перлина» на полке «Лекции».',
    card(
      'Что такое шум Перлина, одним предложением?',
      'Градиентный шум: плавная случайная функция, у которой близкие точки получают похожие значения; строится из случайных градиентов на сетке.',
    ),
    card(
      'Запиши кривую сглаживания улучшенного шума Перлина.',
      '6t⁵ − 15t⁴ + 10t³',
    ),
    card(
      'Почему в каждой точке сетки шум равен 0?',
      'Там стрелка от угла к точке нулевой длины, и её скалярное произведение с градиентом — 0.',
    ),
    card(
      'Что меняют октавы?',
      'Детализацию: первая октава задаёт крупные формы, каждая следующая добавляет сверху всё более мелкие и слабые.',
    ),
    card(
      'Lacunarity 2, persistence 0,5: чем четвёртая октава отличается от первой?',
      'Меняется в 8 раз быстрее и в 8 раз слабее.',
    ),
    card(
      'Назови два применения шума кроме рельефа.',
      'Любые два из: облака, дым, огонь, волны, текстуры дерева и мрамора, тряска камеры.',
    ),
    card(
      'Зачем Перлин придумал simplex noise?',
      'Меньше прямых артефактов и гораздо меньше работы в высоких размерностях: у симплекса меньше углов, чем у квадрата или куба.',
    ),
    card(
      'Что такое domain warping?',
      'Подать шум в координаты другого шума: f(p + noise(p)). Формы закручиваются в завитки, как мрамор или дым.',
    ),
    card(
      'Как сделать текстуру шума бесшовной?',
      'Заставить градиенты повторяться с размером тайла: заворачивать координаты сетки по модулю, прежде чем брать градиент.',
    ),
  ),
};
