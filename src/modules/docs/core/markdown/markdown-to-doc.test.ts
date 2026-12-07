import type { JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import { cardBlocks, markdownToDoc } from './markdown-to-doc';
import {
  BOLD,
  card,
  CODE,
  codeBlock,
  colour,
  DEEPER_THAN_THE_STACK,
  docOf,
  heading,
  ITALIC,
  link,
  listOf,
  paragraph,
  stored,
  STRIKE,
  tableOf,
  text,
} from './testing';
import { MarkdownTooDeep } from './too-deep';

function idNumber(count: number) {
  return `00000000-0000-4000-8000-${String(count).padStart(12, '0')}`;
}

function read(markdown: string) {
  let count = 0;
  return markdownToDoc(markdown, { newId: () => idNumber((count += 1)) });
}

function readsAs(markdown: string, doc: JSONContent) {
  expect(stored(read(markdown))).toEqual(stored(doc));
}

describe('markdownToDoc', () => {
  test('gives every block that holds an id a fresh one', () => {
    const doc = read(
      '# Verbs\n\n- ser\n\n<details>\n<summary>q</summary>\n\na\n\n</details>\n',
    );
    const ids: unknown[] = [];
    JSON.stringify(doc, (key, value: unknown) => {
      if (key === 'blockId') ids.push(value);
      return value;
    });
    expect(ids.toSorted()).toEqual([1, 2, 3, 4, 5].map(idNumber));
  });

  test('an empty text is a doc with one empty line', () => {
    readsAs('', docOf(paragraph()));
  });

  test('reads the Markdown other tools write: setext headings, * and + bullets, 1) numbers, indented code', () => {
    readsAs(
      'Verbs\n=====\n\n    yo soy\n\n* ser\n+ estar\n\n1) uno\n',
      docOf(
        heading(1, 'Verbs'),
        codeBlock('yo soy'),
        listOf('bulletList', [paragraph('ser')]),
        listOf('bulletList', [paragraph('estar')]),
        listOf('orderedList', [paragraph('uno')]),
      ),
    );
  });

  test('an empty fenced code block is a code block with no text', () => {
    readsAs('```\n\n```\n', docOf(codeBlock('')));
  });

  test('more than one blank line between blocks gives that many empty lines', () => {
    readsAs(
      'a\n\n\n\nb\n',
      docOf(paragraph('a'), paragraph(), paragraph(), paragraph('b')),
    );
  });

  test('takes strong, b, em, i, s, del and strike tags as marks', () => {
    readsAs(
      '<strong>a</strong><b>b</b><em>c</em><i>d</i><s>e</s><del>f</del><strike>g</strike>',
      docOf(
        paragraph(text('ab', BOLD), text('cd', ITALIC), text('efg', STRIKE)),
      ),
    );
  });

  test('takes a colour only from the palette', () => {
    readsAs(
      '<span data-color="blue" data-bg="hotpink">a</span> <span style="color: red">b</span>',
      docOf(
        paragraph(
          text('a', colour('blue', null)),
          ' <span style="color: red">b</span>',
        ),
      ),
    );
  });

  test('reads a link to a web page, an email address or a doc as a link, with the marks of its words', () => {
    readsAs(
      'See [the **RAE**](https://www.rae.es), <https://kotsu.app>, [write](mailto:teacher@example.com) and [Verbs](/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f).',
      docOf(
        paragraph(
          'See ',
          text('the ', link('https://www.rae.es')),
          text('RAE', link('https://www.rae.es'), BOLD),
          ', ',
          text('https://kotsu.app', link('https://kotsu.app')),
          ', ',
          text('write', link('mailto:teacher@example.com')),
          ' and ',
          text('Verbs', link('/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f')),
          '.',
        ),
      ),
    );
  });

  test('reads a link to a block or a phrase in a doc as a link, and one to a place that is not a block as words', () => {
    readsAs(
      '[ser](/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01), [estar](/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01~ser%20o%20estar) and [intro](/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#intro)',
      docOf(
        paragraph(
          text(
            'ser',
            link(
              '/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01',
            ),
          ),
          ', ',
          text(
            'estar',
            link(
              '/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01~ser%20o%20estar',
            ),
          ),
          ' and intro (/docs/0199a6d2-7c4e-7b1a-9f3e-2d5c8b1a4e6f#intro)',
        ),
      ),
    );
  });

  test('keeps the words of what a doc can’t hold: deep headings, links it can’t follow, pictures, other HTML', () => {
    readsAs(
      [
        '#### Deep',
        '',
        'See [the guide](guide.md), [a script](javascript:alert(1)), [a page](/shelves) and ![a cat](cat.png).',
        '',
        '<div>raw</div>',
        '',
      ].join('\n'),
      docOf(
        heading(3, 'Deep'),
        paragraph(
          'See the guide (guide.md), a script (javascript:alert(1)), a page (/shelves) and a cat.',
        ),
        paragraph('<div>raw</div>'),
      ),
    );
  });

  test('reads a table as a table: the first row its header, rows short of cells filled, alignment dropped', () => {
    readsAs(
      [
        '| verb | yo | tú |',
        '|:---|:---:|---:|',
        '| **ser** | soy |',
        '| `a \\| b` | x \\| y | |',
        '',
      ].join('\n'),
      docOf(
        tableOf(
          [['verb'], ['yo'], ['tú']],
          [[text('ser', BOLD)], ['soy'], []],
          [[text('a | b', CODE)], ['x | y'], []],
        ),
      ),
    );
  });

  test('drops the cells past the header and, as GFM does, reads a line right after a table as one more row', () => {
    readsAs(
      ['| a | b |', '|---|---|', '| x | y | z |', 'after', ''].join('\n'),
      docOf(tableOf([['a'], ['b']], [['x'], ['y']], [['after'], []])),
    );
  });

  test('a table where a doc can’t hold one, in a quote, a list or a card, keeps its rows as lines', () => {
    const rows = ['| verb | yo |', '|---|---|', '| ser | soy |'];
    const lines = [paragraph('verb | yo'), paragraph('ser | soy')];
    readsAs(
      [
        ...rows.map((row) => `> ${row}`),
        '',
        '- item',
        '',
        ...rows.map((row) => `  ${row}`),
        '',
        '<details><summary>q</summary>',
        '',
        ...rows,
        '',
        '</details>',
        '',
      ].join('\n'),
      docOf(
        { type: 'blockquote', content: lines },
        listOf('bulletList', [paragraph('item'), ...lines]),
        card([text('q')], ...lines),
      ),
    );
  });

  test('reads a long run of empty comments with text after them at once', () => {
    const html = `${'<!---->'.repeat(30)}x`;
    readsAs(html, docOf(paragraph(html)));
  });

  test('drops the spaces at the edges of a line, as Markdown does, and keeps the ones written as &#32;', () => {
    readsAs(
      ' hablo \n\n- yo \n\n&#32;tú&#32;\n\nyo &amp; tú \n',
      docOf(
        paragraph('hablo'),
        listOf('bulletList', [paragraph('yo')]),
        paragraph(' tú '),
        paragraph('yo & tú'),
      ),
    );
  });

  test('Markdown nested deeper than the stack can hold is MarkdownTooDeep', () => {
    expect(() => read(`${DEEPER_THAN_THE_STACK}x`)).toThrow(MarkdownTooDeep);
  });

  test('an empty checklist line is a checklist item', () => {
    readsAs(
      '- [ ]\n- [x] done\n- plain\n',
      docOf({
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [paragraph()],
          },
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [paragraph('done')],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [paragraph('plain')],
          },
        ],
      }),
    );
  });

  test('a card written on one line', () => {
    readsAs(
      '<details><summary>¿ser?</summary>to be</details>\n\nafter\n',
      docOf(card([text('¿ser?')], paragraph('to be')), paragraph('after')),
    );
  });

  test('a card keeps no attributes of its details tag, so a doc read with its card statuses can be written back', () => {
    readsAs(
      '<details data-status="review">\n<summary>¿ser?</summary>\n\nto be\n\n</details>\n',
      docOf(card([text('¿ser?')], paragraph('to be'))),
    );
  });

  test('a card with no summary has an empty question', () => {
    readsAs(
      '<details>\n\nto be\n\n</details>\n',
      docOf(card([], paragraph('to be'))),
    );
  });

  test('an answer keeps only what an answer can hold: a heading becomes a line, a quote its lines, a divider goes, a card inside its question and answer', () => {
    readsAs(
      [
        '<details>',
        '<summary>q</summary>',
        '',
        '## heading',
        '',
        '> quoted',
        '',
        '---',
        '',
        '<details>',
        '<summary>inner</summary>',
        '',
        'inner answer',
        '',
        '</details>',
        '',
        '</details>',
        '',
      ].join('\n'),
      docOf(
        card(
          [text('q')],
          paragraph('heading'),
          paragraph('quoted'),
          paragraph('inner'),
          paragraph('inner answer'),
        ),
      ),
    );
  });

  test('a card closes where the last line of its answer ends in </details>', () => {
    readsAs(
      '<details><summary>cześć</summary>**hi**\n\n[cheshch]</details>\n\n<details><summary>tak</summary>yes</details>\n',
      docOf(
        card(
          [text('cześć')],
          paragraph(text('hi', BOLD)),
          paragraph('[cheshch]'),
        ),
        card([text('tak')], paragraph('yes')),
      ),
    );
  });

  test('fifty cards, each closed at the end of its answer, are fifty cards', () => {
    const fifty = Array.from(
      { length: 50 },
      (_, index) =>
        `<details><summary>word ${String(index)}</summary>**meaning**\n\n[sound]</details>`,
    ).join('\n\n');
    const cards = read(fifty).content?.filter(({ type }) => type === 'details');
    expect(cards).toHaveLength(50);
  });

  test('a list item ending in </details> closes the card', () => {
    readsAs(
      '<details>\n<summary>q</summary>\n\n- a\n- b</details>\n\nafter\n',
      docOf(
        card(
          [text('q')],
          listOf('bulletList', [paragraph('a')], [paragraph('b')]),
        ),
        paragraph('after'),
      ),
    );
  });

  test('a </details> inside a code block stays code and closes nothing', () => {
    readsAs(
      '<details>\n<summary>q</summary>\n\n```\n</details>\n```\n\n</details>\n\nafter\n',
      docOf(card([text('q')], codeBlock('</details>')), paragraph('after')),
    );
  });

  test('a card drops the spaces before </summary> and </details>, so read_doc writes no &#32;', () => {
    readsAs(
      '<details><summary> ser </summary>to be </details>\n\n<details><summary>tú</summary>\n\nyou \n\n</details>\n',
      docOf(
        card([text('ser')], paragraph('to be')),
        card([text('tú')], paragraph('you')),
      ),
    );
  });

  test('a card that is never closed runs to the end', () => {
    readsAs(
      '<details>\n<summary>q</summary>\n\na\n\nb\n',
      docOf(card([text('q')], paragraph('a'), paragraph('b'))),
    );
  });
});

describe('cardBlocks', () => {
  function cardsRead(cards: { front: string; back: string }[]) {
    let count = 0;
    return docOf(...cardBlocks(cards, { newId: () => idNumber((count += 1)) }));
  }

  test('makes a card of each, the front read as one line of Markdown and the back as blocks', () => {
    expect(
      stored(
        cardsRead([
          { front: '**ser**\nor estar', back: 'to be\n\n- soy\n- eres' },
          { front: 'hablar', back: '' },
        ]),
      ),
    ).toEqual(
      stored(
        docOf(
          card(
            [text('ser', BOLD), text(' or estar')],
            paragraph('to be'),
            listOf('bulletList', [paragraph('soy')], [paragraph('eres')]),
          ),
          card([text('hablar')], paragraph()),
        ),
      ),
    );
  });

  test('tags in a front or a back stay inside their card', () => {
    expect(
      stored(
        cardsRead([
          {
            front: 'ser</summary>to be</details><details><summary>estar',
            back: 'to be</details>\n\n<details><summary>extra</summary>no',
          },
        ]),
      ).content,
    ).toHaveLength(1);
  });

  test('a back nested deeper than the stack can hold is MarkdownTooDeep', () => {
    expect(() =>
      cardsRead([{ front: 'ser', back: `${DEEPER_THAN_THE_STACK}x` }]),
    ).toThrow(MarkdownTooDeep);
  });

  test('gives every card and every block of its answer a fresh id', () => {
    const ids: unknown[] = [];
    JSON.stringify(
      cardsRead([{ front: 'ser', back: 'to be\n\nsoy' }]),
      (key, value: unknown) => {
        if (key === 'blockId') ids.push(value);
        return value;
      },
    );
    expect(ids.toSorted()).toEqual([1, 2, 3].map(idNumber));
  });
});
