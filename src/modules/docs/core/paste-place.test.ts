import { findChildren, getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { expect, test } from 'vitest';

import { DocKit } from './doc-kit';
import {
  card,
  codeBlock,
  docOf,
  listOf,
  paragraph,
  tableOf,
} from './markdown/testing';
import { pastePlaceAt } from './paste-place';

const schema = getSchema([DocKit]);

const DOC: JSONContent = docOf(
  paragraph('a line'),
  listOf('bulletList', [paragraph('a list item')]),
  codeBlock('some code'),
  tableOf([['a header'], ['x']], [['a cell'], ['y']]),
  card(
    [{ type: 'text', text: 'a question' }],
    listOf('bulletList', [paragraph('a list item in an answer')]),
  ),
);

function placeOf(words: string) {
  const doc = Node.fromJSON(schema, DOC);
  const [found] = findChildren(
    doc,
    (node) => node.isText && node.text === words,
  );
  if (!found) throw new Error(`no "${words}" in the doc`);
  return pastePlaceAt(doc.resolve(found.pos + 1));
}

test('a paste goes into the doc, an answer, a cell or a question, and into code as no place for Markdown', () => {
  expect(
    [
      'a line',
      'a list item',
      'some code',
      'a header',
      'a cell',
      'a question',
      'a list item in an answer',
    ].map(placeOf),
  ).toEqual(['doc', 'doc', null, 'cell', 'cell', 'question', 'answer']);
});
