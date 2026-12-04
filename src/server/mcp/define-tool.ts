import 'server-only';

import type { z } from 'zod';

import type { Ctx } from '../ctx/load-ctx';

type ToolDefinition<Input extends z.ZodObject, Result> = {
  name: string;
  description: string;
  input: Input;
  readOnly: boolean;
  run: (ctx: Ctx, input: z.output<Input>) => Promise<Result>;
  format: (result: Result) => string;
};

export type McpTool = {
  name: string;
  description: string;
  input: z.ZodObject;
  readOnly: boolean;
  call: (ctx: Ctx, input: unknown) => Promise<string>;
};

export function defineTool<Input extends z.ZodObject, Result>({
  run,
  format,
  ...tool
}: ToolDefinition<Input, Result>): McpTool {
  return {
    ...tool,
    call: async (ctx, input) => format(await run(ctx, tool.input.parse(input))),
  };
}
