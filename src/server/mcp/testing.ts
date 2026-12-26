import 'server-only';

import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';

import type { TokenScope } from '@/lib/token-scopes';

import type { Ctx } from '../ctx/load-ctx';
import { createMcpRoute } from './create-mcp-route';
import type { McpTool } from './define-tool';

const MCP_URL = 'http://kotsu.test/api/mcp';

export async function connectAs(
  ctx: Ctx,
  tools: McpTool[],
  scope: TokenScope = 'read',
) {
  const route = createMcpRoute({
    mcpUrl: MCP_URL,
    authenticate: () => Promise.resolve({ status: 'allowed', ctx, scope }),
    tools,
  });
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      fetch: (url, init) => route(new Request(url, init)),
    }),
  );
  return client;
}

export async function callTool(
  client: Client,
  name: string,
  args: Record<string, unknown> = {},
) {
  const result = await client.callTool({ name, arguments: args });
  const [first] = result.content;
  return {
    text: first?.type === 'text' ? first.text : '',
    isError: result.isError ?? false,
  };
}
