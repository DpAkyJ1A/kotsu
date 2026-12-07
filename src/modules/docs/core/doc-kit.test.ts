import { getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { describe, expect, test } from 'vitest';

import { DocKit } from './doc-kit';

const schema = getSchema([DocKit]);

function parse(json: JSONContent) {
  const doc = Node.fromJSON(schema, json);
  doc.check();
  return doc;
}

function text(value: string, marks?: string[]): JSONContent {
  return {
    type: 'text',
    text: value,
    ...(marks && { marks: marks.map((type) => ({ type })) }),
  };
}

function paragraph(...content: JSONContent[]): JSONContent {
  return { type: 'paragraph', content };
}

function card(question: JSONContent[], ...answer: JSONContent[]): JSONContent {
  return {
    type: 'details',
    content: [
      { type: 'detailsSummary', content: question },
      { type: 'detailsContent', content: answer },
    ],
  };
}

function cell(type: string, ...content: JSONContent[]): JSONContent {
  return { type, content };
}

function table(...rows: JSONContent[][]): JSONContent {
  return {
    type: 'table',
    content: rows.map((content) => ({ type: 'tableRow', content })),
  };
}

const ONE_CELL_TABLE = table([cell('tableCell', paragraph(text('a')))]);

function docOf(...content: JSONContent[]): JSONContent {
  return { type: 'doc', content };
}

const EVERY_BLOCK = docOf(
  {
    type: 'heading',
    attrs: { level: 1, blockId: '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01' },
    content: [text('Spanish verbs')],
  },
  paragraph(
    text('Regular verbs end in '),
    text('-ar', ['bold']),
    text(', '),
    text('-er', ['italic']),
    text(' or '),
    text('-ir', ['code']),
    text('; '),
    text('hablo', ['strike']),
    text(', '),
    {
      type: 'text',
      text: 'él',
      marks: [
        {
          type: 'textStyle',
          attrs: { color: 'blue', backgroundColor: 'yellow' },
        },
      ],
    },
  ),
  { type: 'heading', attrs: { level: 3 }, content: [text('Practice')] },
  {
    type: 'bulletList',
    content: [{ type: 'listItem', content: [paragraph(text('hablar'))] }],
  },
  {
    type: 'orderedList',
    content: [{ type: 'listItem', content: [paragraph(text('comer'))] }],
  },
  {
    type: 'taskList',
    content: [
      {
        type: 'taskItem',
        attrs: { checked: true },
        content: [paragraph(text('vivir'))],
      },
    ],
  },
  { type: 'blockquote', content: [paragraph(text('Poco a poco.'))] },
  { type: 'codeBlock', content: [text('yo hablo\ntú hablas')] },
  { type: 'horizontalRule' },
  table(
    [
      cell('tableHeader', paragraph(text('verb', ['bold']))),
      cell('tableHeader', paragraph(text('yo'))),
    ],
    [
      cell('tableCell', paragraph(text('ser'))),
      cell('tableCell', paragraph(text('soy'), { type: 'hardBreak' })),
    ],
  ),
  paragraph(text('Line one'), { type: 'hardBreak' }, text('line two')),
  paragraph(
    text('See '),
    {
      type: 'text',
      text: 'the RAE',
      marks: [{ type: 'link', attrs: { href: 'https://www.rae.es' } }],
    },
    text(' and '),
    {
      type: 'text',
      text: 'Irregular verbs',
      marks: [
        {
          type: 'link',
          attrs: { href: '/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f' },
        },
      ],
    },
  ),
  card(
    [text('¿Qué significa '), text('hablar', ['italic']), text('?')],
    paragraph(text('to speak')),
    {
      type: 'bulletList',
      content: [{ type: 'listItem', content: [paragraph(text('hablo'))] }],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [paragraph(text('say it out loud'))],
        },
      ],
    },
    { type: 'codeBlock', content: [text('hablar()')] },
  ),
);

test('builds the schema in Node, without a DOM, with the blocks and marks of Markdown and the colours of text', () => {
  expect(typeof document).toBe('undefined');
  expect(Object.keys(schema.nodes).sort()).toEqual([
    'blockquote',
    'bulletList',
    'codeBlock',
    'details',
    'detailsContent',
    'detailsSummary',
    'doc',
    'hardBreak',
    'heading',
    'horizontalRule',
    'listItem',
    'orderedList',
    'paragraph',
    'table',
    'tableCell',
    'tableHeader',
    'tableRow',
    'taskItem',
    'taskList',
    'text',
  ]);
  expect(Object.keys(schema.marks).sort()).toEqual([
    'bold',
    'code',
    'italic',
    'link',
    'strike',
    'textStyle',
  ]);
});

test('gives a blockId to every block that holds text, to every list item and to every card, and to nothing else', () => {
  const withBlockId = Object.values(schema.nodes)
    .filter((type) => 'blockId' in (type.spec.attrs ?? {}))
    .map(({ name }) => name)
    .sort();

  expect(withBlockId).toEqual([
    'blockquote',
    'codeBlock',
    'details',
    'heading',
    'listItem',
    'paragraph',
    'taskItem',
  ]);
});

test('takes a doc with every block and every mark', () => {
  expect(parse(EVERY_BLOCK).toJSON()).toMatchObject(EVERY_BLOCK);
});

test.each<[string, JSONContent]>([
  ['a node it does not know', docOf({ type: 'image' })],
  [
    'underline, which Markdown has no way to write',
    docOf(paragraph(text('hola', ['underline']))),
  ],
  [
    'a list item outside a list',
    docOf({ type: 'listItem', content: [paragraph(text('hola'))] }),
  ],
  ['a text node without text', docOf(paragraph(text('')))],
  [
    'a mark inside a code block',
    docOf({ type: 'codeBlock', content: [text('hola', ['bold'])] }),
  ],
  ['a doc with no block at all', docOf()],
  [
    'a heading in the answer of a card',
    docOf(card([text('¿Qué?')], { type: 'heading', attrs: { level: 2 } })),
  ],
  [
    'a quote in the answer of a card',
    docOf(
      card([text('¿Qué?')], { type: 'blockquote', content: [paragraph()] }),
    ),
  ],
  [
    'a card in the answer of a card',
    docOf(card([text('¿Qué?')], card([text('¿Y?')], paragraph()))),
  ],
  [
    'a card without an answer',
    docOf({
      type: 'details',
      content: [{ type: 'detailsSummary', content: [text('¿Qué?')] }],
    }),
  ],
  [
    'a block in the question of a card',
    docOf(card([paragraph(text('¿Qué?'))], paragraph())),
  ],
  [
    'a table in the answer of a card',
    docOf(card([text('¿Qué?')], ONE_CELL_TABLE)),
  ],
  [
    'a table in a list',
    docOf({
      type: 'bulletList',
      content: [{ type: 'listItem', content: [paragraph(), ONE_CELL_TABLE] }],
    }),
  ],
  [
    'a table in a quote',
    docOf({ type: 'blockquote', content: [ONE_CELL_TABLE] }),
  ],
  [
    'a cell with two lines',
    docOf(table([cell('tableCell', paragraph(), paragraph())])),
  ],
  [
    'a heading in a cell',
    docOf(table([cell('tableCell', { type: 'heading', attrs: { level: 2 } })])),
  ],
])('refuses %s', (_, json) => {
  expect(() => parse(json)).toThrow();
});

describe('what the check leaves to saveDoc (task 1.5)', () => {
  test('drops an attribute it does not know instead of refusing it, so the doc to save is the parsed one', () => {
    const json = docOf({
      type: 'paragraph',
      attrs: { colour: 'red' },
      content: [text('hola')],
    });

    expect(parse(json).toJSON()).toEqual(
      docOf({
        type: 'paragraph',
        attrs: { blockId: null },
        content: [text('hola')],
      }),
    );
  });

  test('takes any value of a known attribute, such as heading level 7', () => {
    const json = docOf({
      type: 'heading',
      attrs: { level: 7 },
      content: [text('hola')],
    });

    expect(() => parse(json)).not.toThrow();
  });

  test('takes a root that is not a doc', () => {
    expect(parse(paragraph(text('hola'))).type.name).toBe('paragraph');
  });
});
