import { Editor, type JSONContent } from '@tiptap/core';
import { AllSelection } from '@tiptap/pm/state';
import { expect, onTestFinished, test } from 'vitest';

import { CARD } from './card-parts';
import { cardsInDoc } from './cards-in-doc';
import { DocKit } from './doc-kit';

const VERBS_ID = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const FOOD_ID = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';

function card(blockId: string, question: string): JSONContent {
  return {
    type: CARD,
    attrs: { blockId },
    content: [
      { type: 'detailsSummary', content: [{ type: 'text', text: question }] },
      {
        type: 'detailsContent',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text: 'sí' }] },
        ],
      },
    ],
  };
}

function docOf(...content: JSONContent[]): JSONContent {
  return { type: 'doc', content };
}

async function openedEditor(content: JSONContent) {
  const created = Promise.withResolvers<Editor>();
  const editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: [DocKit],
    content,
    onCreate: ({ editor: opened }) => {
      created.resolve(opened);
    },
  });
  onTestFinished(() => {
    editor.destroy();
  });
  return created.promise;
}

function putTheCaretAtTheEnd(editor: Editor) {
  editor.commands.setTextSelection(editor.state.doc.content.size - 1);
}

function cardIdsOf(editor: Editor) {
  return cardsInDoc(editor.getJSON())?.map(({ blockId }) => blockId);
}

test('a card pasted twice into the doc it came from gets a new id each time', async () => {
  const editor = await openedEditor(
    docOf(card(VERBS_ID, 'hablar'), { type: 'paragraph' }),
  );
  const copied = editor.getHTML();
  putTheCaretAtTheEnd(editor);

  editor.view.pasteHTML(copied);
  editor.view.pasteHTML(copied);

  const ids = cardIdsOf(editor);
  expect(ids).toHaveLength(3);
  expect(ids?.[0]).toBe(VERBS_ID);
  expect(new Set(ids).size).toBe(3);
});

test('the whole doc copied and pasted under itself keeps every card id unique', async () => {
  const editor = await openedEditor(
    docOf(card(VERBS_ID, 'hablar'), card(FOOD_ID, 'comer'), {
      type: 'paragraph',
    }),
  );
  const { dom } = editor.view.serializeForClipboard(
    new AllSelection(editor.state.doc).content(),
  );
  putTheCaretAtTheEnd(editor);

  editor.view.pasteHTML(dom.innerHTML);

  const ids = cardIdsOf(editor);
  expect(ids).toHaveLength(4);
  expect(new Set(ids).size).toBe(4);
});

test('two pasted cards that share an id the doc lacks get two ids from UniqueID, which re-ids inside the pasted range', async () => {
  const twins = await openedEditor(docOf(card(FOOD_ID, 'comer')));
  const copiedCard = twins.getHTML();
  const editor = await openedEditor(docOf({ type: 'paragraph' }));

  editor.view.pasteHTML(copiedCard + copiedCard);

  const ids = cardIdsOf(editor);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
});

test('a doc opened with two cards that share an id is not repaired on load', async () => {
  const editor = await openedEditor(
    docOf(card(VERBS_ID, 'hablar'), card(VERBS_ID, 'comer')),
  );

  expect(cardsInDoc(editor.getJSON())).toBeNull();
});
