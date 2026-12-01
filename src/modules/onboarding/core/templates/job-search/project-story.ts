import type { Locale } from 'next-intl';

import { card, doc } from '../markdown';

const EXAMPLE = [
  card(
    'What did the project do, and for whom?',
    'A booking app for a small dental clinic: patients book and move their appointments online instead of calling.',
  ),
  card(
    'What was your part?',
    'I built the booking flow and the admin calendar, and set up the deployment.',
  ),
  card(
    'What was the hardest decision?',
    'Two patients could grab the same slot at once. I moved the check into the database, with a unique constraint, instead of checking in the app first.',
  ),
  card(
    'What was the result?',
    'Calls to the front desk dropped by about a third in the first month, and there has not been a double booking since.',
  ),
  card(
    'What would you do differently?',
    'Talk to the front desk earlier: half of my first admin screen was things they never used.',
  ),
];

export const PROJECT_STORY: Record<Locale, string> = {
  en: doc(
    'How to tell the story of a project in an interview, on an invented example. Make a copy of this doc for each of your projects and replace the answers with your own.',
    '## The shape of the story',
    '- **Situation**: what the project was and who it was for\n- **Task**: what you had to do\n- **Action**: what you did yourself, and the hardest decision\n- **Result**: what changed, with a number if you have one',
    '## Example: a clinic booking app',
    ...EXAMPLE,
  ),
  ru: doc(
    'Как рассказать о проекте на собеседовании — на выдуманном примере. Сделай копию дока для каждого своего проекта и замени ответы своими. Ответы на английском, как на собеседовании.',
    '## Из чего состоит рассказ',
    '- **Situation**: что за проект и для кого\n- **Task**: что нужно было сделать тебе\n- **Action**: что ты сделал сам и какое решение было самым трудным\n- **Result**: что изменилось, с цифрой, если она есть',
    '## Пример: запись в клинику',
    ...EXAMPLE,
  ),
};
