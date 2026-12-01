import type { Locale } from 'next-intl';

import { doc } from '../markdown';

export const WHERE_TO_LOOK: Record<Locale, string> = {
  en: doc(
    'Where to look for a job, and a weekly routine that keeps the search going. Add the places that work for you.',
    '## Job boards',
    '- [LinkedIn Jobs](https://www.linkedin.com/jobs/): the biggest one; set alerts and sort by date\n- [Indeed](https://www.indeed.com): local and international roles\n- [Glassdoor](https://www.glassdoor.com): roles next to salaries and company reviews',
    '## Remote',
    '- [We Work Remotely](https://weworkremotely.com)\n- [Remote OK](https://remoteok.com)\n- [Remotive](https://remotive.com)\n- [Himalayas](https://himalayas.app/jobs)',
    '## Startups',
    '- [Wellfound](https://wellfound.com/jobs): startup roles, often with the salary and equity shown\n- [Hacker News: Who is hiring?](https://hnhiring.com): the monthly thread, searchable',
    '## Straight from the company',
    'Many companies post roles only on their own careers page, run by Greenhouse, Lever or Ashby. A Google search such as `site:jobs.lever.co react remote` (or `job-boards.greenhouse.io`, `jobs.ashbyhq.com`) finds them.',
    '## A weekly routine',
    '- [ ] Apply to five roles that fit, each with a CV tailored to it\n- [ ] Write to two people at companies you like\n- [ ] Follow up on applications older than a week\n- [ ] Practise the interview cards\n- [ ] Note what worked and what did not',
  ),
  ru: doc(
    'Где искать работу и недельная рутина, чтобы поиск не останавливался. Дописывай места, которые работают для тебя.',
    '## Сайты с вакансиями',
    '- [LinkedIn Jobs](https://www.linkedin.com/jobs/): самый большой; заведи оповещения и сортируй по дате\n- [Indeed](https://www.indeed.com): местные и международные вакансии\n- [Glassdoor](https://www.glassdoor.com): вакансии рядом с зарплатами и отзывами о компаниях',
    '## Удалёнка',
    '- [We Work Remotely](https://weworkremotely.com)\n- [Remote OK](https://remoteok.com)\n- [Remotive](https://remotive.com)\n- [Himalayas](https://himalayas.app/jobs)',
    '## Стартапы',
    '- [Wellfound](https://wellfound.com/jobs): вакансии в стартапах, часто с зарплатой и долей\n- [Hacker News: Who is hiring?](https://hnhiring.com): ежемесячный тред с поиском',
    '## Напрямую в компании',
    'Многие компании публикуют вакансии только у себя на сайте, через Greenhouse, Lever или Ashby. Их находит поиск в Google вроде `site:jobs.lever.co react remote` (или `job-boards.greenhouse.io`, `jobs.ashbyhq.com`).',
    '## Рутина на неделю',
    '- [ ] Откликнуться на пять подходящих вакансий, под каждую своё резюме\n- [ ] Написать двум людям из компаний, которые нравятся\n- [ ] Напомнить о себе по откликам старше недели\n- [ ] Потренировать карточки к собеседованию\n- [ ] Записать, что сработало, а что нет',
  ),
};
