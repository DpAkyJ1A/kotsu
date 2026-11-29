import { Editor, type JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import { DocKit } from './doc-kit';
import { canLink } from './doc-link';
import { linkTo, rangeToLink, unlink } from './link-commands';

const RAE = 'https://www.rae.es/';
const VERBS = '/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f';

function linked(value: string, href = RAE): JSONContent {
  return {
    type: 'text',
    text: value,
    marks: [{ type: 'link', attrs: { href } }],
  };
}

function editorWith(...content: JSONContent[]) {
  return new Editor({
    element: null,
    extensions: [DocKit],
    content: { type: 'doc', content: [{ type: 'paragraph', content }] },
  });
}

const SEE_THE_RAE = [
  { type: 'text', text: 'See ' },
  linked('the RAE'),
  { type: 'text', text: ' today' },
];

function positionOf(editor: Editor, words: string) {
  return editor.state.doc.textContent.indexOf(words) + 1;
}

function linksIn(editor: Editor) {
  const links: [string, unknown][] = [];
  editor.state.doc.descendants((node) => {
    const link = node.marks.find(({ type }) => type.name === 'link');
    if (link) links.push([node.text ?? '', link.attrs.href]);
  });
  return links;
}

describe('rangeToLink', () => {
  test('takes the whole link around a caret inside it', () => {
    const editor = editorWith(...SEE_THE_RAE);
    const start = positionOf(editor, 'the RAE');
    editor.commands.setTextSelection(start + 3);

    expect(rangeToLink(editor.state)).toEqual({ from: start, to: start + 7 });
  });

  test('takes the whole link around words selected inside it', () => {
    const editor = editorWith(...SEE_THE_RAE);
    const start = positionOf(editor, 'the RAE');
    editor.commands.setTextSelection({ from: start + 4, to: start + 7 });

    expect(rangeToLink(editor.state)).toEqual({ from: start, to: start + 7 });
  });

  test('takes only the caret right after a link, so a new link goes there instead of changing that one', () => {
    const editor = editorWith(...SEE_THE_RAE);
    const end = positionOf(editor, ' today');
    editor.commands.setTextSelection(end);

    expect(rangeToLink(editor.state)).toEqual({ from: end, to: end });
  });

  test('takes a selection that runs out of a link as it is', () => {
    const editor = editorWith(...SEE_THE_RAE);
    const from = positionOf(editor, 'RAE');
    const to = positionOf(editor, 'day');
    editor.commands.setTextSelection({ from, to });

    expect(rangeToLink(editor.state)).toEqual({ from, to });
  });
});

describe('linkTo', () => {
  test('puts linked text at a caret', () => {
    const editor = editorWith({ type: 'text', text: 'See ' });

    linkTo(editor, { from: 5, to: 5 }, { href: VERBS, text: 'Verbs' });

    expect(linksIn(editor)).toEqual([['Verbs', VERBS]]);
    expect(editor.state.doc.textContent).toBe('See Verbs');
  });

  test('links the words of a range, and a new address replaces the old one', () => {
    const editor = editorWith(...SEE_THE_RAE);
    const start = positionOf(editor, 'the RAE');

    linkTo(editor, { from: start, to: start + 7 }, { href: VERBS, text: '' });

    expect(linksIn(editor)).toEqual([['the RAE', VERBS]]);
  });
});

test('unlink keeps the words', () => {
  const editor = editorWith(...SEE_THE_RAE);
  const start = positionOf(editor, 'the RAE');

  unlink(editor, { from: start, to: start + 7 });

  expect(linksIn(editor)).toEqual([]);
  expect(editor.state.doc.textContent).toBe('See the RAE today');
});

test('canLink refuses code, which holds no other mark', () => {
  const editor = new Editor({
    element: null,
    extensions: [DocKit],
    content: {
      type: 'doc',
      content: [
        { type: 'codeBlock', content: [{ type: 'text', text: 'ser()' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'ser' }] },
      ],
    },
  });

  editor.commands.setTextSelection({ from: 2, to: 4 });
  expect(canLink(editor.state)).toBe(false);
  editor.commands.setTextSelection({ from: 10, to: 12 });
  expect(canLink(editor.state)).toBe(true);
});
