import 'server-only';

import type { TokenScope } from '@/lib/token-scopes';

import type { Ctx } from '../ctx/load-ctx';

export type McpAccess =
  | { status: 'allowed'; ctx: Ctx; scope: TokenScope }
  | { status: 'unauthenticated' }
  | { status: 'rate_limited'; retryAfterSeconds: number };
