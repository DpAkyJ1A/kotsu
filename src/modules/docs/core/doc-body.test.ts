import type { JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import { DocBody } from './doc-body';

const BLOCK_ID = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';

function text(value: string): JSONContent {
  return { type: 'text', text: value };
}

function paragraph(value: string, attrs?: Record<string, unknown>) {
  return { type: 'paragraph', ...(attrs && { attrs }), content: [text(value)] };
}

function docOf(...content: unknown[]) {
  return { type: 'doc', content };
}

function linked(href: unknown) {
  return docOf({
    type: 'paragraph',
    content: [
      {
        type: 'text',
        text: 'hablo',
        marks: [{ type: 'link', attrs: { href } }],
      },
    ],
  });
}

function coloured(attrs: Record<string, unknown>) {
  return docOf({
    type: 'paragraph',
    content: [
      { type: 'text', text: 'hablo', marks: [{ type: 'textStyle', attrs }] },
    ],
  });
}

const EVERY_BLOCK_AT_ITS_DEFAULTS = docOf(
  { type: 'heading', attrs: { level: 1 }, content: [text('Verbs')] },
  paragraph('Regular verbs'),
  {
    type: 'bulletList',
    content: [{ type: 'listItem', content: [paragraph('hablar')] }],
  },
  {
    type: 'orderedList',
    content: [{ type: 'listItem', content: [paragraph('comer')] }],
  },
  {
    type: 'taskList',
    content: [{ type: 'taskItem', content: [paragraph('vivir')] }],
  },
  { type: 'blockquote', content: [paragraph('Poco a poco.')] },
  { type: 'codeBlock', content: [text('yo hablo')] },
  { type: 'horizontalRule' },
  card(),
  tableWithACell(),
);

function tableWithACell(attrs?: Record<string, unknown>) {
  return {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: [
          {
            type: 'tableHeader',
            ...(attrs && { attrs }),
            content: [paragraph('verb')],
          },
        ],
      },
    ],
  };
}

function card(attrs?: Record<string, unknown>) {
  return {
    type: 'details',
    ...(attrs && { attrs }),
    content: [
      { type: 'detailsSummary', content: [text('¿Qué significa hablar?')] },
      { type: 'detailsContent', content: [paragraph('to speak')] },
    ],
  };
}

describe('DocBody', () => {
  test('takes a doc with every block, each attribute at its default, and gives back the doc as the schema reads it', () => {
    const body = DocBody.parse(EVERY_BLOCK_AT_ITS_DEFAULTS);

    expect(body.content?.[0]).toEqual({
      type: 'heading',
      attrs: { blockId: null, level: 1 },
      content: [text('Verbs')],
    });
    expect(body.content?.[3]?.attrs).toEqual({ start: 1, type: null });
    expect(body.content?.[8]?.attrs).toEqual({ blockId: null });
    expect(body.content?.[9]?.content?.[0]?.content?.[0]?.attrs).toEqual({
      colspan: 1,
      rowspan: 1,
      colwidth: null,
    });
  });

  test('takes a card with its id', () => {
    expect(DocBody.safeParse(docOf(card({ blockId: BLOCK_ID }))).success).toBe(
      true,
    );
  });

  test('takes the values its attributes may have', () => {
    expect(
      DocBody.safeParse(
        docOf(
          {
            type: 'heading',
            attrs: { level: 3, blockId: BLOCK_ID },
            content: [text('Practice')],
          },
          {
            type: 'orderedList',
            attrs: { start: 0, type: 'a' },
            content: [{ type: 'listItem', content: [paragraph('comer')] }],
          },
          {
            type: 'taskList',
            content: [
              {
                type: 'taskItem',
                attrs: { checked: true },
                content: [paragraph('vivir')],
              },
            ],
          },
          {
            type: 'codeBlock',
            attrs: { language: 'js' },
            content: [text('yo hablo')],
          },
        ),
      ).success,
    ).toBe(true);
  });

  test('takes text in a colour and on a background of the palette', () => {
    expect(
      DocBody.safeParse(coloured({ color: 'red', backgroundColor: 'yellow' }))
        .success,
    ).toBe(true);
    expect(DocBody.safeParse(coloured({ color: 'blue' })).success).toBe(true);
  });

  test.each([
    ['a web page', 'https://www.rae.es/conjugar'],
    ['an email address', 'mailto:teacher@example.com'],
    ['a doc', `/docs/${BLOCK_ID}`],
    ['a block in a doc', `/docs/${BLOCK_ID}#${BLOCK_ID}`],
    ['a phrase in a doc', `/docs/${BLOCK_ID}#${BLOCK_ID}~ser%20o%20estar`],
  ])('takes a link to %s', (_, href) => {
    expect(DocBody.safeParse(linked(href)).success).toBe(true);
  });

  test('drops what a link brings from elsewhere besides its address, such as a target', () => {
    const json = docOf({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'hablo',
          marks: [
            {
              type: 'link',
              attrs: { href: 'https://www.rae.es', target: '_self' },
            },
          ],
        },
      ],
    });

    expect(DocBody.parse(json).content?.[0]?.content?.[0]?.marks).toEqual([
      { type: 'link', attrs: { href: 'https://www.rae.es' } },
    ]);
  });

  test('drops an attribute of a mark the schema does not know, as it does for a block', () => {
    expect(DocBody.parse(coloured({ color: 'red', fontSize: '72px' }))).toEqual(
      docOf({
        type: 'paragraph',
        attrs: { blockId: null },
        content: [
          {
            type: 'text',
            text: 'hablo',
            marks: [
              {
                type: 'textStyle',
                attrs: { color: 'red', backgroundColor: null },
              },
            ],
          },
        ],
      }),
    );
  });

  test('drops an attribute the schema does not know instead of keeping it', () => {
    expect(
      DocBody.parse(docOf(paragraph('hola', { onclick: 'alert(1)' }))),
    ).toEqual(docOf(paragraph('hola', { blockId: null })));
  });

  test.each<[string, unknown]>([
    ['a root that is not a doc', paragraph('hola')],
    ['a node it does not know', docOf({ type: 'image' })],
    ['a block in the wrong place', docOf({ type: 'listItem', content: [] })],
    ['heading level 4', docOf({ type: 'heading', attrs: { level: 4 } })],
    [
      'a block id that is not a uuid',
      docOf(paragraph('hola', { blockId: 'x' })),
    ],
    ['a card id that is not a uuid', docOf(card({ blockId: 'x' }))],
    [
      'a checklist item ticked with a string',
      docOf({
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: 'true' },
            content: [paragraph('vivir')],
          },
        ],
      }),
    ],
    [
      'a numbered list that starts below zero',
      docOf({
        type: 'orderedList',
        attrs: { start: -1 },
        content: [{ type: 'listItem', content: [paragraph('comer')] }],
      }),
    ],
    [
      'a numbered list in a style HTML does not have',
      docOf({
        type: 'orderedList',
        attrs: { type: 'x' },
        content: [{ type: 'listItem', content: [paragraph('comer')] }],
      }),
    ],
    [
      'a code block whose language is not text',
      docOf({ type: 'codeBlock', attrs: { language: 1 } }),
    ],
    ['a cell merged across columns', docOf(tableWithACell({ colspan: 2 }))],
    ['a cell merged across rows', docOf(tableWithACell({ rowspan: 2 }))],
    ['a column with a width', docOf(tableWithACell({ colwidth: [120] }))],
    ['a text colour outside the palette', coloured({ color: 'teal' })],
    ['a text colour as a hex value', coloured({ color: '#ff0000' })],
    [
      'a background outside the palette',
      coloured({ backgroundColor: 'rgb(255, 0, 0)' }),
    ],
    [
      'a palette colour in another case',
      coloured({ backgroundColor: 'Yellow' }),
    ],
    ['a link that runs a script', linked('javascript:alert(1)')],
    ['a link to another page of the app', linked('/shelves')],
    [
      'a link to a place in a doc that is not a block',
      linked(`/docs/${BLOCK_ID}#intro`),
    ],
    ['a link without an address', linked(null)],
    [
      'an unknown node type named like a property of every object',
      docOf({ type: '__proto__' }),
    ],
    ['a list of blocks instead of a doc', [paragraph('hola')]],
    ['text', 'hola'],
    ['null', null],
  ])('refuses %s', (_, json) => {
    expect(DocBody.safeParse(json).success).toBe(false);
  });
});
