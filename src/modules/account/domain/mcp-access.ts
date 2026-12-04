import 'server-only';

import { pickLocale } from '@/lib/pick-locale';
import type { Ctx } from '@/server/ctx/load-ctx';
import type { McpAccess } from '@/server/mcp/mcp-access';
import { findOrCreateSettings } from '@/server/settings';

import { bearerToken } from '../core/bearer-token';
import {
  MCP_REQUESTS_PER_MINUTE,
  secondsUntilNextWindow,
} from '../core/mcp-rate-limit';
import { recordTokenUse } from './record-token-use';

export async function mcpAccess(
  { db, now }: Pick<Ctx, 'db' | 'now'>,
  headers: Headers,
): Promise<McpAccess> {
  const raw = bearerToken(headers.get('authorization'));
  if (!raw) return { status: 'unauthenticated' };

  const use = await recordTokenUse({ db, now }, raw);
  if (!use) return { status: 'unauthenticated' };

  if (use.requestsThisMinute > MCP_REQUESTS_PER_MINUTE) {
    return {
      status: 'rate_limited',
      retryAfterSeconds: secondsUntilNextWindow(now),
    };
  }

  const settings = await findOrCreateSettings(db, {
    userId: use.userId,
    locale: pickLocale({
      cookie: undefined,
      acceptLanguage: headers.get('accept-language'),
    }),
  });
  return {
    status: 'allowed',
    scope: use.scope,
    ctx: { userId: use.userId, db, now, settings },
  };
}
