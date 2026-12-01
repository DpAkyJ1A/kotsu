import { describe, expect } from 'vitest';

import { dbTest as test } from '@/server/db/testing';

import { LIMITS } from '../core/search';
import { search } from './queries';
import { insertCard, insertDoc, insertShelf, signIn } from './testing';

const titles = (found: { items: { title: string }[] }) =>
  found.items.map(({ title }) => title);

describe('search', () => {
  test('finds a doc by an English word in its text and marks the word in a snippet', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const jobs = await insertShelf(ada, 'Jobs');
    const prep = await insertDoc(
      ada,
      jobs,
      'Interview prep',
      'Tell the story of a hard bug you fixed last year.',
    );
    await insertDoc(ada, jobs, 'Salary', 'Ask for the range first.');

    expect(await search(ada, { q: 'bug' })).toEqual({
      shelves: [],
      items: [
        {
          id: prep,
          kind: 'doc',
          title: 'Interview prep',
          shelfName: 'Jobs',
          snippet: [
            { text: 'Tell the story of a hard ', hit: false },
            { text: 'bug', hit: true },
            { text: ' you fixed last year', hit: false },
          ],
        },
      ],
      cards: [],
    });
  });

  test('finds Russian words by their beginning, but not by another form of the word', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const words = await insertShelf(ada, 'Слова');
    await insertDoc(ada, words, 'Кухня', 'Повторять карточки каждый вечер');
    await insertDoc(ada, words, 'Дорога', 'Билеты и вокзал');

    expect(titles(await search(ada, { q: 'Карт' }))).toEqual(['Кухня']);
    expect(titles(await search(ada, { q: 'карточка' }))).toEqual([]);
  });

  test('needs every word of the query, each as a beginning', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Spanish');
    await insertDoc(ada, shelf, 'Verbs', 'irregular verbs in the past tense');
    await insertDoc(ada, shelf, 'Travel', 'irregular trains');

    expect(titles(await search(ada, { q: 'irreg pas' }))).toEqual(['Verbs']);
  });

  test('finds a doc by its title with a typo, without a snippet', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Languages');
    await insertDoc(ada, shelf, 'Испанский', 'hola');
    await insertDoc(ada, shelf, 'Practice', 'daily');

    const english = await search(ada, { q: 'pracitce' });
    expect(english.items).toMatchObject([{ title: 'Practice', snippet: null }]);
    expect(titles(await search(ada, { q: 'испанкий' }))).toEqual(['Испанский']);
  });

  test('gives no snippet when only the title has the words', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Spanish');
    await insertDoc(ada, shelf, 'Verbs', 'ser and estar');

    expect((await search(ada, { q: 'verbs' })).items).toMatchObject([
      { title: 'Verbs', snippet: null },
    ]);
  });

  test('leaves out a title too far from a typo: word similarity under 0.4', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Jobs');
    await insertDoc(ada, shelf, 'Practice', 'daily');

    expect(titles(await search(ada, { q: 'react' }))).toEqual([]);
  });

  test('ranks a doc whose title matches above one where only the text does', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Spanish');
    await insertDoc(ada, shelf, 'Kitchen', 'the verbs of cooking');
    await insertDoc(ada, shelf, 'Verbs', 'ser and estar');
    await insertDoc(ada, shelf, 'Adverbs', 'rápido');

    expect(titles(await search(ada, { q: 'verbs' }))).toEqual([
      'Verbs',
      'Kitchen',
      'Adverbs',
    ]);
  });

  test('finds a shelf by its name, also with a typo', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const spanish = await insertShelf(ada, 'Spanish words', 'a0');
    await insertShelf(ada, 'Jobs', 'a1');

    const found = [{ id: spanish, name: 'Spanish words', color: 'teal' }];
    expect((await search(ada, { q: 'spa' })).shelves).toEqual(found);
    expect((await search(ada, { q: 'spansh' })).shelves).toEqual(found);
  });

  test('finds live cards by the question or the answer, with their doc', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const kitchen = await insertDoc(
      ada,
      await insertShelf(ada, 'Spanish'),
      'Kitchen',
    );
    const fork = await insertCard(ada, kitchen, 'el tenedor', 'the fork');
    const spoon = await insertCard(ada, kitchen, 'la cuchara', 'the spoon');
    await insertCard(ada, kitchen, 'el cuchillo', 'the knife', ada.now);

    const found = await search(ada, { q: 'cuch' });
    expect(found.cards).toEqual([
      {
        id: spoon.id,
        itemId: kitchen,
        blockId: spoon.blockId,
        front: 'la cuchara',
        docTitle: 'Kitchen',
      },
    ]);
    expect((await search(ada, { q: 'fork' })).cards).toMatchObject([
      { id: fork.id },
    ]);
  });

  test("never finds another person's shelves, docs or cards", async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const bob = await signIn(db, 'bob@example.com');
    const shelf = await insertShelf(bob, 'Spanish');
    const doc = await insertDoc(bob, shelf, 'Spanish verbs', 'spanish');
    await insertCard(bob, doc, 'spanish?', 'yes');

    expect(await search(ada, { q: 'spanish' })).toEqual({
      shelves: [],
      items: [],
      cards: [],
    });
  });

  test('gives each group at most its limit', async ({ db }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelves = await Promise.all(
      Array.from({ length: LIMITS.shelves + 1 }, (_, index) =>
        insertShelf(ada, `Notes ${String(index)}`, `a${String(index)}`),
      ),
    );
    const [first = ''] = shelves;
    const docs = await Promise.all(
      Array.from({ length: LIMITS.items + 1 }, () =>
        insertDoc(ada, first, 'Notes'),
      ),
    );
    const [doc = ''] = docs;
    for (let index = 0; index <= LIMITS.cards; index += 1) {
      await insertCard(ada, doc, `notes ${String(index)}`, '');
    }

    const found = await search(ada, { q: 'notes' });
    expect(found.shelves).toHaveLength(LIMITS.shelves);
    expect(found.items).toHaveLength(LIMITS.items);
    expect(found.cards).toHaveLength(LIMITS.cards);
  });

  test('finds nothing for an empty query or one without words', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Notes');
    await insertDoc(ada, shelf, 'Notes', 'some text');

    const nothing = { shelves: [], items: [], cards: [] };
    expect(await search(ada, { q: '   ' })).toEqual(nothing);
    expect(await search(ada, { q: '?!' })).toEqual(nothing);
  });

  test('reads query syntax and quotes as plain text, never as an error', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Notes');
    await insertDoc(ada, shelf, 'Notes', "it's a & b, (x) <-> :* \\path");

    for (const q of ["it's", 'a & b | !c', '(x', ':*', '<->', '\\path', "'"]) {
      await expect(search(ada, { q })).resolves.toBeDefined();
    }
    expect(titles(await search(ada, { q: "it's a" }))).toEqual(['Notes']);
  });

  test('matches a word with dots as one word, the way the doc stored it', async ({
    db,
  }) => {
    const ada = await signIn(db, 'ada@example.com');
    const shelf = await insertShelf(ada, 'Jobs');
    await insertDoc(ada, shelf, 'Stack', 'Five years of React.js and Node');

    expect(titles(await search(ada, { q: 'react.js' }))).toEqual(['Stack']);
    expect(titles(await search(ada, { q: 'react' }))).toEqual(['Stack']);
  });
});
