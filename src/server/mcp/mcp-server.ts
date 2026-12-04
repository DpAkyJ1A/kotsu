import 'server-only';

import { type CallToolResult, McpServer } from '@modelcontextprotocol/server';

import type { Ctx } from '../ctx/load-ctx';
import { errorCode } from '../domain';
import type { McpTool } from './define-tool';
import { toolErrorText } from './tool-error-text';

const SERVER_INFO = { name: 'kotsu', version: '1.0.0' };

export function mcpServer(ctx: Ctx, tools: McpTool[]) {
  const server = new McpServer(SERVER_INFO);
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.input,
        annotations: {
          readOnlyHint: tool.readOnly,
          destructiveHint: false,
        },
      },
      (input) => callTool(tool, ctx, input),
    );
  }
  return server;
}

async function callTool(
  tool: McpTool,
  ctx: Ctx,
  input: unknown,
): Promise<CallToolResult> {
  try {
    return text(await tool.call(ctx, input));
  } catch (error) {
    return { ...text(toolErrorText(errorCode(error))), isError: true };
  }
}

function text(content: string) {
  return { content: [{ type: 'text' as const, text: content }] };
}
