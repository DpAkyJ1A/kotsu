import { z } from 'zod';

import { TOKEN_SCOPES, type TokenScope } from '@/lib/token-scopes';

export type ConnectRequest = {
  clientName: string;
  returnsTo: string;
  access: TokenScope;
};

export const ConnectAnswer = z.strictObject({
  query: z.string(),
  access: z.enum(TOKEN_SCOPES).nullable(),
});

export type ConnectAnswer = z.infer<typeof ConnectAnswer>;

const THIS_COMPUTER = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function isThisComputer(host: string) {
  return THIS_COMPUTER.test(host);
}

export function accessOptions(asked: TokenScope): readonly TokenScope[] {
  return asked === 'read_write' ? ['read', 'read_write'] : ['read'];
}
