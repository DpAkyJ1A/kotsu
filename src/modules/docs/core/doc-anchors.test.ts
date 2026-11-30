import type { JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import { anchorAt, anchorsIn, SHOWN_LENGTH, shownText } from './doc-anchors';
import {
  BOLD,
  card,
  docOf,
  HARD_BREAK,
  heading,
  listOf,
  paragraph,
  text,
} from './markdown/testing';

const KITCHEN = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const FRIDGE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';
const VERBS = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f03';
const LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f04';
const EMPTY = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f05';

function withId(blockId: string, node: JSONContent): JSONContent {
  return { ...node, attrs: { ...node.attrs, blockId } };
}

const DOC = docOf(
  withId(VERBS, heading(2, 'Verbs')),
  withId(LINE, paragraph('Hablo, ', text('hablas', BOLD))),
  listOf('bulletList', [withId(KITCHEN, heading(3, 'In the kitchen'))]),
  withId(FRIDGE, card([text('la nevera')], paragraph('the fridge'))),
  withId(EMPTY, heading(1, '')),
);

describe('anchorsIn', () => {
  test('lists the headings with text and the cards with a question, in doc order, also inside lists', () => {
    expect(anchorsIn(DOC)).toEqual([
      { blockId: VERBS, kind: 'heading', level: 2, text: 'Verbs' },
      { blockId: KITCHEN, kind: 'heading', level: 3, text: 'In the kitchen' },
      { blockId: FRIDGE, kind: 'card', level: null, text: 'la nevera' },
    ]);
  });

  test('gives nothing for a doc without headings or cards', () => {
    expect(anchorsIn(docOf(withId(LINE, paragraph('Hablo'))))).toEqual([]);
  });
});

describe('anchorAt', () => {
  test('finds any block by its id, a card by its question', () => {
    expect(anchorAt(DOC, LINE)).toEqual({
      blockId: LINE,
      kind: 'text',
      level: null,
      text: 'Hablo, hablas',
    });
    expect(anchorAt(DOC, FRIDGE)?.text).toBe('la nevera');
    expect(anchorAt(DOC, KITCHEN)?.kind).toBe('heading');
  });

  test('gives nothing for an id the doc does not have', () => {
    expect(anchorAt(DOC, '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f09')).toBeNull();
  });
});

describe('shownText', () => {
  test('puts the text on one line, line breaks and runs of spaces as one space', () => {
    expect(shownText('  ser\nand   estar ')).toBe('ser and estar');
  });

  test(`cuts a text longer than ${String(SHOWN_LENGTH)} characters with an ellipsis`, () => {
    const shown = shownText(`${'a'.repeat(SHOWN_LENGTH)} b`);
    expect(shown).toHaveLength(SHOWN_LENGTH);
    expect(shown.endsWith('…')).toBe(true);
  });
});

test('a line break in a heading reads as a space', () => {
  const broken = withId(VERBS, {
    type: 'heading',
    attrs: { level: 1 },
    content: [text('ser'), HARD_BREAK, text('estar')],
  });
  expect(anchorsIn(docOf(broken))[0]?.text).toBe('ser estar');
});
