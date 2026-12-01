import type { Locale } from 'next-intl';

import type { Templates } from './template';
import { courseTemplate } from './templates/course/course';
import { jobSearchTemplate } from './templates/job-search/job-search';
import { languageTemplate } from './templates/language/language';

export function templatesIn(locale: Locale): Templates {
  return {
    language: languageTemplate(locale),
    course: courseTemplate(locale),
    jobSearch: jobSearchTemplate(locale),
    blank: { shelves: [] },
  };
}
