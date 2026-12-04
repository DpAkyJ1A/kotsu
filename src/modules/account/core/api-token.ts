import { z } from 'zod';

import { TOKEN_SCOPES } from '@/lib/token-scopes';

export const TOKEN_START = 'kotsu_';
export const TOKEN_RANDOM_LENGTH = 43;
export const TOKEN_PREFIX_LENGTH = 12;
export const MAX_TOKENS = 20;
export const TOKEN_NAME_MAX_LENGTH = 60;

const RAW_TOKEN = new RegExp(
  `^${TOKEN_START}[0-9A-Za-z]{${String(TOKEN_RANDOM_LENGTH)}}$`,
);

const TokenName = z.string().trim().min(1).max(TOKEN_NAME_MAX_LENGTH);

export const CreateTokenInput = z.strictObject({
  name: TokenName,
  scope: z.enum(TOKEN_SCOPES),
});

export const RenameTokenInput = z.strictObject({
  id: z.uuid(),
  name: TokenName,
});

export const TokenIdInput = z.strictObject({ id: z.uuid() });

const ApiToken = z.object({
  id: z.string(),
  name: z.string(),
  prefix: z.string(),
  scope: z.enum(TOKEN_SCOPES),
  createdAt: z.coerce.date(),
  lastUsedAt: z.coerce.date().nullable(),
});

export type ApiToken = z.infer<typeof ApiToken>;

export const ApiTokenList = z.array(ApiToken);

export function looksLikeToken(raw: string) {
  return RAW_TOKEN.test(raw);
}

export function tokenTag(prefix: string) {
  return `${prefix.slice(TOKEN_START.length)}…`;
}
