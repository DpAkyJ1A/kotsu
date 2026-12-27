import { z } from 'zod';

import { TOKEN_SCOPES } from '@/lib/token-scopes';

import type { AssistantId } from './mcp-setup';

export const ChangeAppAccessInput = z.strictObject({
  id: z.uuid(),
  scope: z.enum(TOKEN_SCOPES),
});

export const DisconnectAppInput = z.strictObject({ id: z.uuid() });

export const ConnectedApp = z.object({
  id: z.string(),
  clientId: z.string(),
  name: z.string(),
  scope: z.enum(TOKEN_SCOPES),
  connectedAt: z.coerce.date().nullable(),
  lastUsedAt: z.coerce.date().nullable(),
});

export type ConnectedApp = z.infer<typeof ConnectedApp>;

export function assistantOfClient(clientId: string): AssistantId | null {
  if (clientId.startsWith('https://claude.ai/oauth/claude-code')) {
    return 'claude-code';
  }
  if (clientId.startsWith('https://claude.ai/')) return 'claude';
  if (clientId.startsWith('https://chatgpt.com/')) return 'chatgpt';
  return null;
}
