import type { Locale } from 'next-intl';

import type { Template } from '../../template';
import { ASSIGNMENT } from './assignment';
import { EXAM_QUESTIONS } from './exam';
import { PERLIN_NOISE } from './perlin-noise';

const NAMES = {
  en: {
    lectures: 'Lectures',
    perlinNoise: 'Perlin noise',
    assignments: 'Assignments',
    heightmap: 'Assignment 1: a heightmap',
    examPrep: 'Exam prep',
    examQuestions: 'Exam questions',
  },
  ru: {
    lectures: 'Лекции',
    perlinNoise: 'Шум Перлина',
    assignments: 'Задания',
    heightmap: 'Задание 1: карта высот',
    examPrep: 'Подготовка к экзамену',
    examQuestions: 'Вопросы к экзамену',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function courseTemplate(locale: Locale): Template {
  const names = NAMES[locale];
  return {
    shelves: [
      {
        name: names.lectures,
        docs: [{ title: names.perlinNoise, markdown: PERLIN_NOISE[locale] }],
      },
      {
        name: names.assignments,
        docs: [{ title: names.heightmap, markdown: ASSIGNMENT[locale] }],
      },
      {
        name: names.examPrep,
        docs: [
          { title: names.examQuestions, markdown: EXAM_QUESTIONS[locale] },
        ],
      },
    ],
  };
}
