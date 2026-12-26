import 'server-only';

import { and, arrayContains, eq, gt, isNull } from 'drizzle-orm';

import { accessOf } from '@/lib/oauth-scopes';
import { accessTokenHash } from '@/server/auth/oauth-token';
import type { Ctx } from '@/server/ctx/load-ctx';
import { user } from '@/server/db/schema/auth';
import { oauthAccessToken } from '@/server/db/schema/oauth';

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
      .select({ userId: user.id, scopes: oauthAccessToken.scopes })
      .from(oauthAccessToken)
      .innerJoin(user, eq(user.id, oauthAccessToken.userId))
      .where(
        and(
          eq(oauthAccessToken.token, tokenHash),
          arrayContains(oauthAccessToken.resources, [mcpUrl]),
          gt(oauthAccessToken.expiresAt, now),
          isNull(oauthAccessToken.revoked),
        ),
      ),
  );
  const counter = countRequest({ db, now }, owner);

  const [use] = await db
    .with(owner, counter)
    .select({
      userId: owner.userId,
      scopes: owner.scopes,
      requestsThisMinute: counter.count,
    })
    .from(owner)
    .innerJoin(counter, eq(counter.userId, owner.userId));
  const scope = use && accessOf(use.scopes);
  if (!scope) return null;
  return {
    userId: use.userId,
    scope,
    requestsThisMinute: use.requestsThisMinute,
  };
}
