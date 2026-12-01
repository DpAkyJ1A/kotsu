import { getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { describe, expect, test } from 'vitest';

import { DocKit } from './doc-kit';
import { firstMatchFrom, matchesIn, queryWords } from './find-matches';

const schema = getSchema([DocKit]);

function docOf(...content: JSONContent[]) {
  return Node.fromJSON(schema, { type: 'doc', content });
}

function line(...content: JSONContent[]): JSONContent {
  return { type: 'paragraph', content };
}

function text(words: string): JSONContent {
  return { type: 'text', text: words };
}

function foundWords(doc: Node, query: string) {
  return matchesIn(doc, queryWords(query)).map(({ from, to }) =>
    doc.textBetween(from, to),
  );
}

describe('queryWords', () => {
  test('takes the words of a query in lower case, once each, without punctuation', () => {
    expect(queryWords('  Собес, АНГЛ! собес  ')).toEqual(['собес', 'англ']);
  });

  test('gives no words for a query of spaces and punctuation', () => {
    expect(queryWords(' ?! … ')).toEqual([]);
  });
});

describe('matchesIn', () => {
  test('finds whole words that begin with a query word, in any case', () => {
    const doc = docOf(line(text('Тестикс и тест. Протест, ТЕСТ')));

    expect(foundWords(doc, 'тест')).toEqual(['Тестикс', 'тест', 'ТЕСТ']);
  });

  test('finds the words of every query word, in the order of the doc', () => {
    const doc = docOf(
      line(text('English for the собеседование')),
      line(text('Собес на английском')),
    );

    expect(foundWords(doc, 'собес англ')).toEqual([
      'собеседование',
      'Собес',
      'английском',
    ]);
  });

  test('finds words in headings, lists, quotes, card questions and answers', () => {
    const doc = docOf(
      { type: 'heading', attrs: { level: 2 }, content: [text('Verbs')] },
      {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [line(text('verb one'))] }],
      },
      { type: 'blockquote', content: [line(text('a verb'))] },
      {
        type: 'details',
        content: [
          { type: 'detailsSummary', content: [text('Which verb?')] },
          { type: 'detailsContent', content: [line(text('Verbo'))] },
        ],
      },
    );

    expect(foundWords(doc, 'verb')).toEqual([
      'Verbs',
      'verb',
      'verb',
      'verb',
      'Verbo',
    ]);
  });

  test('keeps the places right after a line break and inside marked text', () => {
    const doc = docOf(
      line(
        text('one '),
        { type: 'hardBreak' },
        { type: 'text', text: 'past', marks: [{ type: 'bold' }] },
        text(' tense'),
      ),
    );

    expect(foundWords(doc, 'past tense')).toEqual(['past', 'tense']);
  });

  test('finds nothing without words to find', () => {
    expect(matchesIn(docOf(line(text('anything'))), [])).toEqual([]);
  });
});

describe('firstMatchFrom', () => {
  const matches = [
    { from: 1, to: 5 },
    { from: 10, to: 14 },
  ];

  test('starts at the match the place is in, or the next one after it', () => {
    expect(firstMatchFrom(matches, 0)).toBe(0);
    expect(firstMatchFrom(matches, 3)).toBe(0);
    expect(firstMatchFrom(matches, 5)).toBe(1);
  });

  test('goes round to the first match after the last one, and has none to start at without matches', () => {
    expect(firstMatchFrom(matches, 14)).toBe(0);
    expect(firstMatchFrom([], 0)).toBe(-1);
  });
});
