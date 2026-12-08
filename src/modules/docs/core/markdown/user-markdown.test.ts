import { describe, expect, test } from 'vitest';

import { card, docOf, link, paragraph, tableOf, text } from './testing';
import { userMarkdownOf } from './user-markdown';

const ORIGIN = 'https://kotsu.test';
const DOC_ID = '0193f9d2-7c1e-7a4b-9c1d-2e3f4a5b6c7d';
const BLOCK_ID = '0193f9d2-7c1e-7a4b-9c1d-000000000001';

describe('userMarkdownOf', () => {
  test('a card is written without its practice status', () => {
    const doc = docOf(card([text('Ser or estar?')], paragraph('Estar.')));

    expect(userMarkdownOf(doc, ORIGIN)).toBe(
      '<details>\n<summary>Ser or estar?</summary>\n\nEstar.\n\n</details>\n',
    );
  });

  test('a link to a doc gets the whole address, with its anchor', () => {
    const doc = docOf(
      paragraph(text('verbs', link(`/docs/${DOC_ID}#${BLOCK_ID}`))),
    );

    expect(userMarkdownOf(doc, ORIGIN)).toBe(
      `[verbs](${ORIGIN}/docs/${DOC_ID}#${BLOCK_ID})\n`,
    );
  });

  test('a link to a doc inside a table cell or a card answer gets the whole address too', () => {
    const toTheDoc = link(`/docs/${DOC_ID}`);
    const doc = docOf(
      tableOf([[text('in a cell', toTheDoc)]]),
      card([text('Where?')], paragraph(text('in an answer', toTheDoc))),
    );

    const markdown = userMarkdownOf(doc, ORIGIN);

    expect(markdown).toContain(`[in a cell](${ORIGIN}/docs/${DOC_ID})`);
    expect(markdown).toContain(`[in an answer](${ORIGIN}/docs/${DOC_ID})`);
    expect(markdown).not.toContain('](/docs/');
  });

  test('a link to a web page stays as it is', () => {
    const doc = docOf(
      paragraph(text('tables', link('https://example.com/ser'))),
    );

    expect(userMarkdownOf(doc, ORIGIN)).toBe(
      '[tables](https://example.com/ser)\n',
    );
  });

  test('an empty doc is an empty string', () => {
    expect(userMarkdownOf(docOf(paragraph()), ORIGIN)).toBe('');
  });
});
