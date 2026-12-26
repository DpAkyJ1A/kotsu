import 'server-only';

import { lt } from 'drizzle-orm';

import type { Db } from '@/server/db/client';
import {
  oauthAccessToken,
  oauthClientAssertion,
  oauthRefreshToken,
} from '@/server/db/schema/oauth';

export async function deleteExpiredOAuthRows(db: Db, now: Date) {
  await db.delete(oauthAccessToken).where(lt(oauthAccessToken.expiresAt, now));
  await db
    .delete(oauthRefreshToken)
    .where(lt(oauthRefreshToken.expiresAt, now));
  await db
    .delete(oauthClientAssertion)
    .where(lt(oauthClientAssertion.expiresAt, now));
}
