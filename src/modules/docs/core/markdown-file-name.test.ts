import { describe, expect, test } from 'vitest';

import { markdownFileNameOf } from './markdown-file-name';

describe('markdownFileNameOf', () => {
  test('the title becomes the file name', () => {
    expect(markdownFileNameOf('Ser vs estar')).toBe('Ser vs estar.md');
  });

  test('characters a file system refuses become spaces', () => {
    expect(markdownFileNameOf('a/b\\c:d*e?f"g<h>i|j\u0007k')).toBe(
      'a b c d e f g h i j k.md',
    );
  });

  test('runs of spaces and the edges are tidied', () => {
    expect(markdownFileNameOf('  Week   1 / plan  ')).toBe('Week 1 plan.md');
  });

  test('a long title is cut to 200 bytes without splitting an emoji', () => {
    expect(markdownFileNameOf(`${'a'.repeat(187)}🏃‍♀️ run`)).toBe(
      `${'a'.repeat(187)}🏃‍♀️.md`,
    );
    expect(markdownFileNameOf(`${'a'.repeat(188)}🏃‍♀️ run`)).toBe(
      `${'a'.repeat(188)}.md`,
    );
  });

  test('a long title in a script of three-byte letters stays under the limit too', () => {
    expect(markdownFileNameOf('漢'.repeat(100))).toBe(`${'漢'.repeat(66)}.md`);
  });

  test('a title with nothing left becomes Untitled.md', () => {
    expect(markdownFileNameOf('???')).toBe('Untitled.md');
  });
});
