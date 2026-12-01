import { describe, expect, test } from 'vitest';

import type { Templates } from './template';
import { previewsOf } from './template-preview';

const TEMPLATES: Templates = {
  language: {
    shelves: [
      {
        name: 'Vocabulary',
        docs: [
          { title: 'Words A1', markdown: 'card card' },
          { title: 'Words A2', markdown: 'card' },
        ],
      },
      { name: 'Speaking', docs: [] },
    ],
  },
  course: { shelves: [{ name: 'Lectures', docs: [] }] },
  jobSearch: { shelves: [] },
  blank: { shelves: [] },
};

function cardWords(markdown: string) {
  return markdown.split(' ').length;
}

describe('previewsOf', () => {
  test("names each template's shelves and counts its docs and their cards", () => {
    expect(previewsOf(TEMPLATES, cardWords).language).toEqual({
      shelves: ['Vocabulary', 'Speaking'],
      docs: 2,
      cards: 3,
    });
  });

  test('counts no docs and no cards for a template with empty shelves', () => {
    expect(previewsOf(TEMPLATES, cardWords).course).toEqual({
      shelves: ['Lectures'],
      docs: 0,
      cards: 0,
    });
  });
});
