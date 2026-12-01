import 'server-only';

import { cache } from 'react';

import { getCtx } from '@/server/ctx/get-ctx';

import { templatePreviewsIn } from './domain/template-previews';

export const isOnboarded = cache(
  async () => (await getCtx()).settings.onboardedAt !== null,
);

export const loadTemplatePreviews = cache(async () =>
  templatePreviewsIn((await getCtx()).settings.locale),
);
