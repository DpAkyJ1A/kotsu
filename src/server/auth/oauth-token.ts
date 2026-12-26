import 'server-only';

import { createHash } from 'node:crypto';

export const ACCESS_TOKEN_START = 'kotsu_at_';
export const REFRESH_TOKEN_START = 'kotsu_rt_';

export function hashOAuthToken(token: string) {
  return createHash('sha256').update(token).digest('base64url');
}

export function accessTokenHash(raw: string) {
  return raw.startsWith(ACCESS_TOKEN_START)
    ? hashOAuthToken(raw.slice(ACCESS_TOKEN_START.length))
    : null;
}
