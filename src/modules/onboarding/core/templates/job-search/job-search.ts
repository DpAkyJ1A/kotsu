import type { Locale } from 'next-intl';

import type { Template } from '../../template';
import { BEHAVIORAL_QUESTIONS } from './behavioral-questions';
import { PROJECT_STORY } from './project-story';
import { TECHNICAL_QUESTIONS } from './technical-questions';
import { WHERE_TO_LOOK } from './where-to-look';

const NAMES = {
  en: {
    jobSearch: 'Job search',
    whereToLook: 'Where to look',
    interviewPrep: 'Interview prep',
    technical: 'Technical questions',
    english: 'English',
    behavioral: 'Behavioral questions',
    projects: 'Projects',
    projectStory: 'Project story (STAR)',
  },
  ru: {
    jobSearch: 'Поиск работы',
    whereToLook: 'Где искать',
    interviewPrep: 'Подготовка к собесам',
    technical: 'Технические вопросы',
    english: 'Английский',
    behavioral: 'Поведенческие вопросы',
    projects: 'Проекты',
    projectStory: 'Рассказ о проекте (STAR)',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export function jobSearchTemplate(locale: Locale): Template {
  const names = NAMES[locale];
  return {
    shelves: [
      {
        name: names.jobSearch,
        docs: [{ title: names.whereToLook, markdown: WHERE_TO_LOOK[locale] }],
      },
      {
        name: names.interviewPrep,
        docs: [{ title: names.technical, markdown: TECHNICAL_QUESTIONS }],
      },
      {
        name: names.english,
        docs: [{ title: names.behavioral, markdown: BEHAVIORAL_QUESTIONS }],
      },
      {
        name: names.projects,
        docs: [{ title: names.projectStory, markdown: PROJECT_STORY[locale] }],
      },
    ],
  };
}
