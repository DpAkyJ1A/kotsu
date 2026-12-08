import type { JSONContent } from '@tiptap/core';
import { describe, expect, test } from 'vitest';

import type { PastePlace } from '../paste-place';
import { markdownToPaste, textToPaste } from './paste-content';
import {
  BOLD,
  DEEPER_THAN_THE_STACK,
  docOf,
  HARD_BREAK,
  heading,
  link,
  listOf,
  paragraph,
  stored,
  tableOf,
  text,
} from './testing';

const ORIGIN = 'https://kotsu.test';
const DOC_ID = '0193f9d2-7c1e-7a4b-9c1d-2e3f4a5b6c7d';
const BLOCK_ID = '0193f9d2-7c1e-7a4b-9c1d-000000000001';
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

function pasted(markdown: string, place: PastePlace) {
  return markdownToPaste(markdown, place, {
    newId: () => crypto.randomUUID(),
    origin: ORIGIN,
  });
}

function blocksOf(markdown: string, place: PastePlace) {
  return stored(docOf(...(pasted(markdown, place) ?? []))).content;
}

function idsIn(nodes: JSONContent[]): unknown[] {
  return nodes.flatMap((node) => {
    const id: unknown = node.attrs?.blockId;
    return [...(id ? [id] : []), ...idsIn(node.content ?? [])];
  });
}

describe('markdownToPaste', () => {
  test('in a doc, Markdown becomes the blocks it writes', () => {
    expect(
      blocksOf('# Verbs\n\n- **ser**\n\n| yo | soy |\n| --- | --- |\n', 'doc'),
    ).toEqual(
      stored(
        docOf(
          heading(1, 'Verbs'),
          listOf('bulletList', [paragraph(text('ser', BOLD))]),
          tableOf([['yo'], ['soy']]),
        ),
      ).content,
    );
  });

  test('every block gets a fresh id of its own', () => {
    const ids = idsIn(pasted('# Verbs\n\n- ser\n- estar\n', 'doc') ?? []);

    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
    expect(ids.every((id) => typeof id === 'string' && UUID.test(id))).toBe(
      true,
    );
  });

  test('a link to a doc here, written with the whole address, becomes a link to the doc', () => {
    expect(
      blocksOf(`[verbs](${ORIGIN}/docs/${DOC_ID}#${BLOCK_ID})`, 'doc'),
    ).toEqual(
      stored(
        docOf(paragraph(text('verbs', link(`/docs/${DOC_ID}#${BLOCK_ID}`)))),
      ).content,
    );
  });

  test('a link to another site stays as it was written', () => {
    expect(blocksOf('[RAE](https://www.rae.es/ser)', 'doc')).toEqual(
      stored(docOf(paragraph(text('RAE', link('https://www.rae.es/ser')))))
        .content,
    );
  });

  test('in a card answer, Markdown keeps only what an answer holds, as create_cards does', () => {
    expect(
      blocksOf('## Ser\n\n> to be\n\n| yo | soy |\n| --- | --- |\n', 'answer'),
    ).toEqual(
      stored(docOf(paragraph('Ser'), paragraph('to be'), paragraph('yo | soy')))
        .content,
    );
  });

  test('in a table cell only inline Markdown turns, and lines join with line breaks', () => {
    expect(pasted('# Ser\n**yo** soy\n- tú', 'cell')).toEqual([
      text('# Ser'),
      HARD_BREAK,
      text('yo', BOLD),
      text(' soy'),
      HARD_BREAK,
      text('- tú'),
    ]);
  });

  test('in a card question lines join with a space', () => {
    expect(pasted('**Ser**\nor estar?', 'question')).toEqual([
      text('Ser', BOLD),
      text(' '),
      text('or estar?'),
    ]);
  });

  test('Markdown nested deeper than the stack can hold pastes no blocks', () => {
    expect(pasted(DEEPER_THAN_THE_STACK, 'doc')).toBeNull();
  });
});

describe('textToPaste', () => {
  test('in a doc or an answer each line of the text is a line, as ProseMirror pastes text', () => {
    expect(textToPaste('# Verbs\n\n- ser\r\n- estar', 'doc')).toEqual([
      paragraph('# Verbs'),
      paragraph('- ser'),
      paragraph('- estar'),
    ]);
  });

  test('in a cell lines join with line breaks, in a card question with a space', () => {
    expect(textToPaste('**yo**\nsoy', 'cell')).toEqual([
      text('**yo**'),
      HARD_BREAK,
      text('soy'),
    ]);
    expect(textToPaste('**yo**\nsoy', 'question')).toEqual([
      text('**yo**'),
      text(' '),
      text('soy'),
    ]);
  });
});
