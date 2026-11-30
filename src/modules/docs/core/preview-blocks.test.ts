import { fc, test as propertyTest } from '@fast-check/vitest';
import type { JSONContent } from '@tiptap/core';
import { expect, test } from 'vitest';

import {
  card,
  colour,
  heading,
  listOf,
  paragraph,
  text,
} from './markdown/testing';
import { plainTextOf } from './plain-text';
import { PREVIEW_LENGTH, previewBlocks } from './preview-blocks';

function words(count: number) {
  return 'palabra '.repeat(count);
}

function textLengthOf(blocks: JSONContent[]) {
  return Array.from(plainTextOf({ type: 'doc', content: blocks })).filter(
    (character) => character !== '\n',
  ).length;
}

test('keeps a short doc as it is, marks and attributes included', () => {
  const blocks = [
    heading(1, 'Kitchen'),
    paragraph(text('la cocina', colour('red', 'yellow')), ' — the kitchen'),
    listOf('taskList', [paragraph('Learn ten words')]),
  ];

  expect(previewBlocks(blocks)).toEqual(blocks);
});

test('leaves out the block ids, which a preview has no use for', () => {
  const withIds = [
    { ...heading(1, 'Kitchen'), attrs: { level: 1, blockId: 'kitchen' } },
    { ...paragraph('la cocina'), attrs: { blockId: 'cocina' } },
  ];

  expect(previewBlocks(withIds)).toEqual([
    heading(1, 'Kitchen'),
    { ...paragraph('la cocina'), attrs: {} },
  ]);
});

test('stops after PREVIEW_LENGTH characters of text, cutting the block it lands in', () => {
  const preview = previewBlocks([
    paragraph(words(50)),
    paragraph(words(50)),
    paragraph('never shown'),
  ]);

  expect(preview).toHaveLength(2);
  expect(textLengthOf(preview)).toBeLessThanOrEqual(PREVIEW_LENGTH);
  expect(textLengthOf(preview.slice(1))).toBeLessThan(words(50).length);
});

test('keeps only the list items that fit, since a whole list is one block', () => {
  const items = Array.from({ length: 500 }, (_, index) => [
    paragraph(`item ${String(index)}`),
  ]);

  const [list] = previewBlocks([listOf('bulletList', ...items)]);

  expect(list?.content?.length).toBeLessThan(100);
});

test('counts every block, so a thousand empty lines still end the preview', () => {
  const empty: JSONContent = { type: 'paragraph' };

  const preview = previewBlocks(Array.from({ length: 1000 }, () => empty));

  expect(preview).toHaveLength(PREVIEW_LENGTH);
});

test('counts a list item as well as the line inside it, so empty items end the preview twice as soon', () => {
  const items = Array.from({ length: 1000 }, () => [{ type: 'paragraph' }]);

  const [list] = previewBlocks([listOf('bulletList', ...items)]);

  expect(list?.content?.length).toBeLessThanOrEqual(PREVIEW_LENGTH / 2);
});

test('keeps only the question of a card, so the answer neither shows nor uses up the length', () => {
  const preview = previewBlocks([
    card([text('¿Cómo se dice fork?')], paragraph(words(100))),
    paragraph('after the card'),
  ]);

  expect(preview).toEqual([
    {
      type: 'details',
      content: [
        { type: 'detailsSummary', content: [text('¿Cómo se dice fork?')] },
      ],
    },
    paragraph('after the card'),
  ]);
});

test('never splits a character made of two code units at the cut', () => {
  const [cut] = previewBlocks([paragraph('🍅'.repeat(PREVIEW_LENGTH + 1))]);

  expect(cut?.content?.[0]?.text?.isWellFormed()).toBe(true);
});

const line = fc
  .array(fc.string({ minLength: 1, maxLength: 200 }), { maxLength: 4 })
  .map((parts) => paragraph(...parts.map((part) => text(part))));

const block = fc.oneof(
  line,
  fc
    .array(line, { minLength: 1, maxLength: 30 })
    .map((lines) => listOf('bulletList', ...lines.map((item) => [item]))),
  fc
    .tuple(line, line)
    .map(([question, answer]) => card(question.content ?? [], answer)),
);

propertyTest.prop([fc.array(block, { maxLength: 8 })])(
  'never shows more than PREVIEW_LENGTH characters of text, whatever the doc',
  (blocks) => {
    expect(textLengthOf(previewBlocks(blocks))).toBeLessThanOrEqual(
      PREVIEW_LENGTH,
    );
  },
);
