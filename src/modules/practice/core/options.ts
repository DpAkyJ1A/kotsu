import { z } from 'zod';

const PracticeOptions = z.object({ mix: z.boolean(), favourWeak: z.boolean() });

export type PracticeOptions = z.infer<typeof PracticeOptions>;

export const FIRST_OPTIONS: PracticeOptions = { mix: true, favourWeak: true };

export function optionsOf(stored: string | null): PracticeOptions {
  const result = PracticeOptions.safeParse(jsonOf(stored));
  return result.success ? result.data : FIRST_OPTIONS;
}

function jsonOf(stored: string | null): unknown {
  if (stored === null) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}
