import 'server-only';

import type { Locale } from 'next-intl';

import { cardCountOf } from '@/modules/docs/api';

import { previewsOf } from '../core/template-preview';
import { templatesIn } from '../core/templates';

export function templatePreviewsIn(locale: Locale) {
  return previewsOf(templatesIn(locale), cardCountOf);
}
