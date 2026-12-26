import 'server-only';

import { and, arrayContains, eq, gt, isNull, sql } from 'drizzle-orm';

import { accessOf } from '@/lib/oauth-scopes';
import { accessTokenHash } from '@/server/auth/oauth-token';
import type { Ctx } from '@/server/ctx/load-ctx';
import { oauthAccessToken, oauthConsent } from '@/server/db/schema/oauth';

import { countRequest } from './count-request';

type ConnectionUse = Pick<Ctx, 'db' | 'now'> & { mcpUrl: string };

export async function recordConnectionUse(
  { db, now, mcpUrl }: ConnectionUse,
  raw: string,
) {
  const tokenHash = accessTokenHash(raw);
  if (!tokenHash) return null;

  const owner = db.$with('owner').as(
    db
      .update(oauthConsent)
      .set({ lastUsedAt: now })
      .from(oauthAccessToken)
      .where(
        and(
          eq(oauthConsent.clientId, oauthAccessToken.clientId),
          eq(oauthConsent.userId, oauthAccessToken.userId),
          eq(oauthAccessToken.token, tokenHash),
          arrayContains(oauthAccessToken.resources, [mcpUrl]),
          gt(oauthAccessToken.expiresAt, now),
          isNull(oauthAccessToken.revoked),
        ),
      )
      .returning({
        userId: oauthConsent.userId,
        tokenScopes: sql<string[]>`${oauthAccessToken.scopes}`.as(
          'token_scopes',
        ),
        allowedScopes: sql<string[]>`${oauthConsent.scopes}`.as(
          'allowed_scopes',
        ),
      }),
  );
  const counter = countRequest({ db, now }, owner);

  const [use] = await db
    .with(owner, counter)
    .select({
      userId: counter.userId,
      tokenScopes: owner.tokenScopes,
      allowedScopes: owner.allowedScopes,
      requestsThisMinute: counter.count,
    })
    .from(owner)
    .innerJoin(counter, eq(counter.userId, owner.userId));
  if (!use) return null;

  const scope = accessOf(
    use.tokenScopes.filter((granted) => use.allowedScopes.includes(granted)),
  );
  if (!scope) return null;
  return {
    userId: use.userId,
    scope,
    requestsThisMinute: use.requestsThisMinute,
  };
}
