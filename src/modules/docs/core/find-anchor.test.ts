import { Editor, type JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import { DocKit } from './doc-kit';
import { findAnchor } from './find-anchor';
import {
  card,
  docOf,
  HARD_BREAK,
  heading,
  paragraph,
  text,
} from './markdown/testing';

const VERBS = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';
const FRIDGE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f03';
const MISSING = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f09';

function withId(blockId: string, node: JSONContent): JSONContent {
  return { ...node, attrs: { ...node.attrs, blockId } };
}

const { doc } = new Editor({
  element: null,
  extensions: [DocKit],
  content: docOf(
    withId(VERBS, heading(2, 'Los verbos')),
    withId(LINE, paragraph('Hablo, ', HARD_BREAK, 'hablas, habla')),
    withId(FRIDGE, card([text('la nevera')], paragraph('the fridge, cold'))),
  ),
}).state;

function textOf(range: { from: number; to: number } | null | undefined) {
  return range ? doc.textBetween(range.from, range.to, undefined, ' ') : null;
}

describe('findAnchor', () => {
  test('finds a block by its id, the whole block', () => {
    const found = findAnchor(doc, { blockId: VERBS });
    expect(textOf(found?.block)).toBe('Los verbos');
    expect(found?.phrase).toBeNull();
  });

  test('finds a phrase in its block, after a line break too', () => {
    const found = findAnchor(doc, { blockId: LINE, quote: ' hablas' });
    expect(textOf(found?.phrase)).toBe(' hablas');
  });

  test('a phrase that is in its block twice leads to the first', () => {
    const found = findAnchor(doc, { blockId: LINE, quote: 'habl' });
    expect(found?.phrase?.from).toBe(
      (found?.block.from ?? 0) + 1 + 'Hablo,  '.length,
    );
  });

  test('finds a phrase anywhere in a card, in its answer too', () => {
    expect(
      textOf(findAnchor(doc, { blockId: FRIDGE, quote: 'fridge' })?.phrase),
    ).toBe('fridge');
  });

  test('a phrase that was rewritten still finds the block, without the phrase', () => {
    const found = findAnchor(doc, { blockId: LINE, quote: 'hablamos' });
    expect(textOf(found?.block)).toBe('Hablo,  hablas, habla');
    expect(found?.phrase).toBeNull();
  });

  test('gives nothing for a block that is gone', () => {
    expect(findAnchor(doc, { blockId: MISSING, quote: 'Hablo' })).toBeNull();
  });
});
