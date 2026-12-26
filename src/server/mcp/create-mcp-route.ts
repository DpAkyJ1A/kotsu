import 'server-only';

import { createMcpHandler } from '@modelcontextprotocol/server';

import type { TokenScope } from '@/lib/token-scopes';

import type { McpTool } from './define-tool';
import type { McpAccess } from './mcp-access';
import { mcpServer } from './mcp-server';
import { signInChallenge } from './protected-resource';

type McpRouteOptions = {
  mcpUrl: string;
  authenticate: (request: Request) => Promise<McpAccess>;
  tools: McpTool[];
};

export function createMcpRoute({
  mcpUrl,
  authenticate,
  tools,
}: McpRouteOptions) {
  return async (request: Request) => {
    const access = await authenticate(request);
    switch (access.status) {
      case 'unauthenticated':
        return refusal(401, 'Missing or unknown token', {
          'WWW-Authenticate': signInChallenge(mcpUrl),
        });
      case 'rate_limited':
        return refusal(429, 'Too many requests', {
          'Retry-After': String(access.retryAfterSeconds),
        });
      case 'allowed': {
        if (await isBatch(request)) {
          return refusal(400, 'Batches are not supported', {});
        }
        const allowedTools = toolsFor(access.scope, tools);
        const handler = createMcpHandler(() =>
          mcpServer(access.ctx, allowedTools),
        );
        return handler.fetch(request);
      }
      default:
        return access satisfies never;
    }
  };
}

async function isBatch(request: Request) {
  if (request.method !== 'POST') return false;
  const body: unknown = await request
    .clone()
    .json()
    .catch(() => null);
  return Array.isArray(body);
}

function toolsFor(scope: TokenScope, tools: McpTool[]) {
  return scope === 'read_write' ? tools : tools.filter((tool) => tool.readOnly);
}

function refusal(status: number, message: string, headers: HeadersInit) {
  return Response.json(
    { jsonrpc: '2.0', error: { code: -32000, message }, id: null },
    { status, headers },
  );
}
