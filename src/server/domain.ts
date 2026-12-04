import 'server-only';

import type { z } from 'zod';

import type { Ctx } from './ctx/load-ctx';

export type AppErrorCode =
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'LIMIT'
  | 'STORAGE_FULL'
  | 'INTERNAL';

export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: AppErrorCode,
    options?: ErrorOptions,
  ) {
    super(code, options);
  }
}

export function errorCode(error: unknown): AppErrorCode {
  if (error instanceof AppError) return error.code;
  console.error(error);
  return 'INTERNAL';
}

export function query<Input extends z.ZodType, Result>(
  schema: Input,
  run: (ctx: Ctx, input: z.output<Input>) => Promise<Result>,
) {
  return async (ctx: Ctx, input: z.input<Input>) =>
    run(ctx, parse(schema, input));
}

export function command<Input extends z.ZodType, Result>(
  schema: Input,
  run: (ctx: Ctx, input: z.output<Input>) => Promise<Result>,
) {
  return async (ctx: Ctx, input: z.input<Input>) =>
    run(ctx, parse(schema, input));
}

command.tx = function transaction<Input extends z.ZodType, Result>(
  schema: Input,
  run: (ctx: Ctx, input: z.output<Input>) => Promise<Result>,
) {
  return command(schema, (ctx, input) =>
    ctx.db.transaction((db) => run({ ...ctx, db }, input)),
  );
};

function parse<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
): z.output<Schema> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new AppError('VALIDATION', { cause: parsed.error });
  }
  if (holdsNul(parsed.data)) throw new AppError('VALIDATION');
  return parsed.data;
}

const NUL = '\u0000';

function holdsNul(value: unknown): boolean {
  if (typeof value === 'string') return value.includes(NUL);
  if (typeof value !== 'object' || value === null) return false;
  return Object.entries(value).some(
    ([key, inner]) => holdsNul(key) || holdsNul(inner),
  );
}
