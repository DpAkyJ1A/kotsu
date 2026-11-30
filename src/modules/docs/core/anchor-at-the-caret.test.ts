import { Editor, type JSONContent } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { describe, expect, test } from 'vitest';

import {
  anchorAtTheCaret,
  anchorOfTheBlockAt,
  LONGEST_QUOTE,
} from './anchor-at-the-caret';
import { DocKit } from './doc-kit';
import {
  card,
  docOf,
  HARD_BREAK,
  heading,
  listOf,
  paragraph,
  text,
} from './markdown/testing';

const VERBS = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';
const ITEM_LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f04';
const FRIDGE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f05';
const ANSWER = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f06';

function withId(blockId: string, node: JSONContent): JSONContent {
  return { ...node, attrs: { ...node.attrs, blockId } };
}

function editorWith(...content: JSONContent[]) {
  return new Editor({
    element: null,
    extensions: [DocKit],
    content: docOf(...content),
  });
}

const DOC = [
  withId(VERBS, heading(2, 'Los verbos')),
  withId(LINE, paragraph('Hablo, hablas, ', HARD_BREAK, 'ella habla')),
  listOf('bulletList', [withId(ITEM_LINE, paragraph('ser and estar'))]),
  withId(
    FRIDGE,
    card([text('la nevera')], withId(ANSWER, paragraph('the fridge'))),
  ),
];

function positionOf(editor: Editor, words: string) {
  let found = -1;
  editor.state.doc.descendants((node, position) => {
    const at = node.isText ? (node.text ?? '').indexOf(words) : -1;
    if (found < 0 && at >= 0) found = position + at;
  });
  return found;
}

function select(editor: Editor, words: string, to = words) {
  const from = positionOf(editor, words);
  editor.commands.setTextSelection({
    from,
    to: positionOf(editor, to) + to.length,
  });
}

describe('anchorAtTheCaret', () => {
  test('with nothing selected, gives the block of the caret and its text', () => {
    const editor = editorWith(...DOC);
    editor.commands.setTextSelection(positionOf(editor, 'verbos'));
    expect(anchorAtTheCaret(editor.state)).toEqual({
      anchor: { blockId: VERBS },
      text: 'Los verbos',
    });
  });

  test('in a list item, gives the line of the caret, the innermost block with an id', () => {
    const editor = editorWith(
      listOf('bulletList', [withId(ITEM_LINE, paragraph('ser and estar'))]),
    );
    editor.commands.setTextSelection(positionOf(editor, 'estar'));
    expect(anchorAtTheCaret(editor.state)?.anchor).toEqual({
      blockId: ITEM_LINE,
    });
  });

  test('anywhere in a card, gives the card and its question', () => {
    const editor = editorWith(...DOC);
    for (const words of ['nevera', 'fridge']) {
      editor.commands.setTextSelection(positionOf(editor, words));
      expect(anchorAtTheCaret(editor.state)).toEqual({
        anchor: { blockId: FRIDGE },
        text: 'la nevera',
      });
    }
  });

  test('with words selected in a block, gives the phrase in that block, a line break read as a space', () => {
    const editor = editorWith(...DOC);
    select(editor, 'hablas', 'ella');
    expect(anchorAtTheCaret(editor.state)).toEqual({
      anchor: { blockId: LINE, quote: 'hablas,  ella' },
      text: 'hablas,  ella',
    });
  });

  test('a phrase in the answer of a card belongs to its line, one in the question to the card', () => {
    const editor = editorWith(...DOC);
    select(editor, 'fridge');
    expect(anchorAtTheCaret(editor.state)?.anchor).toEqual({
      blockId: ANSWER,
      quote: 'fridge',
    });
    select(editor, 'nevera');
    expect(anchorAtTheCaret(editor.state)?.anchor).toEqual({
      blockId: FRIDGE,
      quote: 'nevera',
    });
  });

  test('trims the spaces around a phrase', () => {
    const editor = editorWith(...DOC);
    select(editor, ' verbos');
    expect(anchorAtTheCaret(editor.state)?.anchor.quote).toBe('verbos');
  });

  test(`keeps the first ${String(LONGEST_QUOTE)} characters of a long phrase`, () => {
    const long = 'la '.repeat(LONGEST_QUOTE);
    const editor = editorWith(withId(LINE, paragraph(long)));
    editor.commands.setTextSelection({ from: 1, to: long.length + 1 });
    expect(anchorAtTheCaret(editor.state)?.anchor.quote).toHaveLength(
      LONGEST_QUOTE,
    );
  });

  test('never cuts a long phrase inside a character made of two code units, such as an emoji', () => {
    const long = `${'a'.repeat(LONGEST_QUOTE - 1)}😀 b`;
    const editor = editorWith(withId(LINE, paragraph(long)));
    editor.commands.setTextSelection({ from: 1, to: long.length + 1 });
    const quote = anchorAtTheCaret(editor.state)?.anchor.quote ?? '';
    expect(quote.endsWith('😀')).toBe(true);
    expect(() => encodeURIComponent(quote)).not.toThrow();
  });

  test('a selection over two blocks gives the block it starts in, without a phrase', () => {
    const editor = editorWith(...DOC);
    select(editor, 'verbos', 'Hablo');
    expect(anchorAtTheCaret(editor.state)).toEqual({
      anchor: { blockId: VERBS },
      text: 'Los verbos',
    });
  });

  test('a selected card gives the card', () => {
    const editor = editorWith(...DOC);
    const position = positionOf(editor, 'la nevera') - 2;
    editor.view.dispatch(
      editor.state.tr.setSelection(
        NodeSelection.create(editor.state.doc, position),
      ),
    );
    expect(anchorAtTheCaret(editor.state)?.anchor).toEqual({
      blockId: FRIDGE,
    });
  });
});

describe('anchorOfTheBlockAt', () => {
  test('gives the block around a position', () => {
    const editor = editorWith(...DOC);
    expect(
      anchorOfTheBlockAt(editor.state.doc, positionOf(editor, 'Los')),
    ).toEqual({ anchor: { blockId: VERBS }, text: 'Los verbos' });
  });
});
