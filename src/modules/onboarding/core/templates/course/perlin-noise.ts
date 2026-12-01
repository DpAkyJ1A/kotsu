import type { Locale } from 'next-intl';

import { card, doc } from '../markdown';

export const PERLIN_NOISE: Record<Locale, string> = {
  en: doc(
    'A lecture on one small idea that draws mountains, clouds and fire in games and films. Read it through, then practise the cards.',
    '## Why plain random is not enough',
    '`Math.random()` gives every point a value with no link to its neighbours: TV static. Nature is not like that: a step away from you, the hill is almost as high as where you stand. Perlin noise is randomness that changes smoothly: points close together get close values, points far apart are unrelated.',
    card(
      'What makes Perlin noise different from plain random numbers?',
      'Points close together get close values, so it changes smoothly. Plain random numbers have no link between neighbours.',
    ),
    '## Where it came from',
    'Ken Perlin made it in 1983, after working on the film _Tron_, where computer graphics looked too clean and machine-made. He published it in 1985 in the paper _An Image Synthesizer_, and in 1997 it earned him an Academy Award for Technical Achievement.',
    card(
      'Who invented Perlin noise, and why?',
      'Ken Perlin, in 1983, to make computer graphics look less machine-made after his work on _Tron_.',
    ),
    '## How it works',
    'Picture a grid of points at whole numbers.',
    "1. At every grid point, pick a random direction: a gradient.\n2. For any point, find the grid cell it falls into.\n3. For each corner of that cell, take the dot product of the corner's gradient and the arrow from the corner to the point.\n4. Blend the corner values with a smooth fade curve.",
    "At a grid point itself the arrow has no length, so the noise there is always 0. The fade curve of Perlin's improved version (2002) is 6t⁵ − 15t⁴ + 10t³: it is flat at both ends, so neighbouring cells join without a crease.",
    card(
      'What is stored at each grid point?',
      'A random gradient: a direction, not a height. That is why Perlin noise is called gradient noise.',
    ),
    card(
      'Why blend with a fade curve and not a straight line?',
      'A straight blend leaves visible creases at the edges of the cells. The fade curve is flat at both ends, so the cells join smoothly.',
    ),
    '## Octaves',
    'One layer of noise gives soft hills. For mountains with rocks on them, add layers: each octave changes twice as fast (lacunarity 2) and is half as strong (persistence 0.5). The first layer gives the big shapes, the later ones the detail. The sum is called fractal noise, or fBm.',
    card(
      'What is an octave, and what do lacunarity and persistence set?',
      'An octave is one more layer of noise on top. Lacunarity is how much faster each layer changes (often 2), persistence how much weaker it is (often 0.5).',
    ),
    '## Where it is used',
    '- Terrain: Minecraft builds its worlds from layers of noise, each value a height, a cave or a biome\n- Clouds, smoke and fire\n- Waves on water\n- Wood and marble textures\n- Camera shake and the idle sway of a character',
    card(
      'How does a game turn noise into terrain?',
      'It reads the noise at each point of the ground and uses the value as the height there: a heightmap. Octaves add the rocks and bumps.',
    ),
    '## Its relatives',
    '- **Value noise** keeps random heights at the grid points instead of gradients. Simpler, and it looks blockier.\n- **Simplex noise** (Perlin, 2001) uses triangles instead of squares: fewer straight-line artefacts, and faster in 3D and 4D.\n- **Worley noise** measures the distance to the nearest of scattered points, and looks like cells, stone or scales.',
    card(
      'Value noise or gradient noise: what is the difference?',
      "Value noise keeps a random height at each grid point; gradient noise, such as Perlin's, keeps a random direction there. Gradient noise has fewer blocky artefacts.",
    ),
    '## Read more',
    '- [Improved Noise](https://mrl.cs.nyu.edu/~perlin/noise/): the reference code, by Ken Perlin\n- [The Book of Shaders: Noise](https://thebookofshaders.com/11/)\n- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/), by Red Blob Games',
  ),
  ru: doc(
    'Лекция про одну маленькую идею, которая рисует горы, облака и огонь в играх и фильмах. Прочитай целиком, потом потренируй карточки.',
    '## Почему обычного случайного мало',
    '`Math.random()` даёт каждой точке значение, никак не связанное с соседями: получается телевизионный «снег». В природе так не бывает: в шаге от тебя холм почти той же высоты, что и под ногами. Шум Перлина — случайность, которая меняется плавно: у близких точек близкие значения, у далёких — никак не связанные.',
    card(
      'Чем шум Перлина отличается от обычных случайных чисел?',
      'У близких точек близкие значения, поэтому он меняется плавно. У обычных случайных чисел соседи никак не связаны.',
    ),
    '## Откуда он взялся',
    'Кен Перлин придумал его в 1983 году, после работы над фильмом «Трон», где компьютерная графика выглядела слишком чистой и машинной. В 1985-м он опубликовал статью _An Image Synthesizer_, а в 1997-м получил за шум «Оскар» за технические достижения.',
    card(
      'Кто придумал шум Перлина и зачем?',
      'Кен Перлин, в 1983 году, чтобы компьютерная графика выглядела менее машинной, после работы над «Троном».',
    ),
    '## Как он устроен',
    'Представь сетку из точек с целыми координатами.',
    '1. В каждой точке сетки выбираем случайное направление — градиент.\n2. Для любой точки находим клетку сетки, в которую она попала.\n3. Для каждого угла клетки берём скалярное произведение градиента в углу и стрелки от угла к точке.\n4. Смешиваем значения углов по плавной кривой сглаживания.',
    'В самой точке сетки стрелка нулевой длины, поэтому шум там всегда 0. Кривая сглаживания из улучшенной версии Перлина (2002) — 6t⁵ − 15t⁴ + 10t³: она плоская на обоих концах, и соседние клетки стыкуются без излома.',
    card(
      'Что хранится в каждой точке сетки?',
      'Случайный градиент: направление, а не высота. Поэтому шум Перлина называют градиентным.',
    ),
    card(
      'Зачем смешивать по кривой, а не по прямой?',
      'Прямое смешивание оставляет заметные изломы на краях клеток. Кривая плоская на обоих концах, и клетки стыкуются плавно.',
    ),
    '## Октавы',
    'Один слой шума — это мягкие холмы. Чтобы получились горы с камнями, складываем слои: каждая октава меняется вдвое быстрее (lacunarity 2) и вдвое слабее (persistence 0,5). Первый слой даёт крупные формы, следующие — детали. Сумму называют фрактальным шумом, или fBm.',
    card(
      'Что такое октава и что задают lacunarity и persistence?',
      'Октава — ещё один слой шума сверху. Lacunarity — во сколько раз быстрее меняется каждый слой (обычно 2), persistence — во сколько раз он слабее (обычно 0,5).',
    ),
    '## Где он применяется',
    '- Рельеф: Minecraft строит мир из слоёв шума, каждое значение — высота, пещера или биом\n- Облака, дым и огонь\n- Волны на воде\n- Текстуры дерева и мрамора\n- Тряска камеры и лёгкое покачивание персонажа на месте',
    card(
      'Как игра превращает шум в рельеф?',
      'Берёт значение шума в каждой точке земли и делает его высотой в этом месте: карта высот. Октавы добавляют камни и неровности.',
    ),
    '## Родственники',
    '- **Value noise** хранит в точках сетки случайные высоты вместо градиентов. Проще, но выглядит более квадратным.\n- **Simplex noise** (Перлин, 2001) использует треугольники вместо квадратов: меньше прямых артефактов, и быстрее в 3D и 4D.\n- **Шум Ворли** меряет расстояние до ближайшей из разбросанных точек и похож на клетки, камень или чешую.',
    card(
      'Value noise или градиентный шум: в чём разница?',
      'Value noise хранит в точке сетки случайную высоту, градиентный (как у Перлина) — случайное направление. У градиентного меньше квадратных артефактов.',
    ),
    '## Почитать',
    '- [Improved Noise](https://mrl.cs.nyu.edu/~perlin/noise/): эталонный код от Кена Перлина\n- [The Book of Shaders: Noise](https://thebookofshaders.com/11/)\n- [Making maps with noise functions](https://www.redblobgames.com/maps/terrain-from-noise/) от Red Blob Games',
  ),
};
