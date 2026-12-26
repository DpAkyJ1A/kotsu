import 'server-only';

import { and, desc, eq, exists, gt, isNull, or } from 'drizzle-orm';

import { accessOf } from '@/lib/oauth-scopes';
import type { Ctx } from '@/server/ctx/load-ctx';
import {
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
} from '@/server/db/schema/oauth';
import { AppError, command } from '@/server/domain';

import { type ConnectedApp, DisconnectAppInput } from '../core/connected-app';

export async function listConnectedApps(ctx: Ctx): Promise<ConnectedApp[]> {
  const rows = await ctx.db
    .select({
      id: oauthConsent.id,
      clientId: oauthConsent.clientId,
      name: oauthClient.name,
      scopes: oauthConsent.scopes,
      connectedAt: oauthConsent.createdAt,
      lastUsedAt: oauthConsent.lastUsedAt,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(
      and(
        eq(oauthConsent.userId, ctx.userId),
        or(
          hasLiveToken(ctx, oauthRefreshToken),
          hasLiveToken(ctx, oauthAccessToken),
        ),
      ),
    )
    .orderBy(desc(oauthConsent.createdAt));

  return rows.flatMap(({ scopes, name, ...app }) => {
    const scope = accessOf(scopes);
    if (!scope) return [];
    return [{ ...app, scope, name: name ?? new URL(app.clientId).host }];
  });
}

export const disconnectApp = command.tx(
  DisconnectAppInput,
  async (ctx, { id }) => {
    const [consent] = await ctx.db
      .delete(oauthConsent)
      .where(and(eq(oauthConsent.id, id), eq(oauthConsent.userId, ctx.userId)))
      .returning({ clientId: oauthConsent.clientId });
    if (!consent) throw new AppError('NOT_FOUND');

    for (const token of [oauthAccessToken, oauthRefreshToken]) {
      await ctx.db
        .delete(token)
        .where(
          and(
            eq(token.clientId, consent.clientId),
            eq(token.userId, ctx.userId),
          ),
        );
    }
  },
);

function hasLiveToken(
  ctx: Ctx,
  token: typeof oauthAccessToken | typeof oauthRefreshToken,
) {
  return exists(
    ctx.db
      .select({ id: token.id })
      .from(token)
      .where(
        and(
          eq(token.clientId, oauthConsent.clientId),
          eq(token.userId, oauthConsent.userId),
          gt(token.expiresAt, ctx.now),
          isNull(token.revoked),
        ),
      ),
  );
}
