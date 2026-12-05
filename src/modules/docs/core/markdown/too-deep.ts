const STACK_OVERFLOW = /call stack/i;

export class MarkdownTooDeep extends Error {
  override readonly name = 'MarkdownTooDeep';
}

export function readingNested<Result>(read: () => Result): Result {
  try {
    return read();
  } catch (error) {
    if (error instanceof RangeError && STACK_OVERFLOW.test(error.message)) {
      throw new MarkdownTooDeep(error.message, { cause: error });
    }
    throw error;
  }
}
