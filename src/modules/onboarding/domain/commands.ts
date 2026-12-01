import 'server-only';

import { markOnboarded } from '@/modules/account/api';
import { createDocFromMarkdown } from '@/modules/docs/api';
import { createShelf } from '@/modules/shelves/api';
import { command } from '@/server/domain';

import { CompleteOnboardingInput } from '../core/onboarding';
import { templatesIn } from '../core/templates';

export const completeOnboarding = command.tx(
  CompleteOnboardingInput,
  async (ctx, { templateId, timezone }) => {
    const marked = await markOnboarded(ctx, { timezone });
    if (!marked) return;

    const template = templatesIn(ctx.settings.locale)[templateId];
    for (const { name, docs } of template.shelves) {
      const shelf = await createShelf(ctx, { name });
      for (const doc of docs) {
        await createDocFromMarkdown(ctx, { shelfId: shelf.id, ...doc });
      }
    }
  },
);
