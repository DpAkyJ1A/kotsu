import 'server-only';

import { createHash } from 'node:crypto';

export function hashToken(raw: string) {
  return createHash('sha256').update(raw).digest();
}
