import { z } from 'zod';

import { TOKEN_SCOPES, type TokenScope } from '@/lib/token-scopes';

export const TOKEN_START = 'kotsu_';
export const TOKEN_RANDOM_LENGTH = 43;
export const TOKEN_PREFIX_LENGTH = 12;
export const MAX_TOKENS = 20;

const RAW_TOKEN = new RegExp(
  `^${TOKEN_START}[0-9A-Za-z]{${String(TOKEN_RANDOM_LENGTH)}}$`,
);

export const CreateTokenInput = z.strictObject({
  name: z.string().trim().min(1).max(60),
  scope: z.enum(TOKEN_SCOPES),
});

export const RevokeTokenInput = z.strictObject({ id: z.uuid() });

export type ApiToken = {
  id: string;
  name: string;
  prefix: string;
  scope: TokenScope;
  createdAt: Date;
  lastUsedAt: Date | null;
};

export function looksLikeToken(raw: string) {
  return RAW_TOKEN.test(raw);
}
