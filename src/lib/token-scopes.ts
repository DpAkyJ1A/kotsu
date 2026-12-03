export const TOKEN_SCOPES = ['read', 'read_write'] as const;

export type TokenScope = (typeof TOKEN_SCOPES)[number];
