import 'server-only';

import type { BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';

const AUTHORIZE_PATH = '/oauth2/authorize';
const ASK = { prompt: 'consent' };

export function alwaysAsk() {
  return {
    id: 'always-ask',
    hooks: {
      before: [
        {
          matcher: ({ path, request }) => path === AUTHORIZE_PATH && !!request,
          handler: createAuthMiddleware(() =>
            Promise.resolve({ context: { query: ASK, body: ASK } }),
          ),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
