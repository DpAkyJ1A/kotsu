import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';

import { AnchorFlash, FLASH_MS, flashedIn, withFlash } from './anchor-flash';
import { DocKit } from './doc-kit';
import { findAnchor } from './find-anchor';
import { docOf, heading, paragraph } from './markdown/testing';

const VERBS = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f01';
const LINE = '0e5a8a34-6f0e-4f5c-9a46-0b1d3c2e9f02';

function withId(blockId: string, node: JSONContent): JSONContent {
  return { ...node, attrs: { ...node.attrs, blockId } };
}

async function openedEditor() {
  const created = Promise.withResolvers<Editor>();
  const editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: [DocKit, AnchorFlash],
    content: docOf(
      withId(VERBS, heading(2, 'Los verbos')),
      withId(LINE, paragraph('Hablo, hablas, habla')),
    ),
    onCreate: ({ editor: opened }) => {
      created.resolve(opened);
    },
  });
  onTestFinished(() => {
    editor.destroy();
  });
  const opened = await created.promise;
  vi.useFakeTimers();
  return opened;
}

function flash(editor: Editor, anchor: Parameters<typeof findAnchor>[1]) {
  const found = findAnchor(editor.state.doc, anchor);
  if (found) editor.view.dispatch(withFlash(editor.state.tr, found));
}

describe('AnchorFlash', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('marks a whole block, and takes the mark away after a while', async () => {
    const editor = await openedEditor();
    flash(editor, { blockId: VERBS });
    expect(flashedIn(editor.view.dom)?.tagName).toBe('H2');

    vi.advanceTimersByTime(FLASH_MS);
    expect(flashedIn(editor.view.dom)).toBeNull();
  });

  test('marks only the phrase, through edits around it', async () => {
    const editor = await openedEditor();
    flash(editor, { blockId: LINE, quote: 'hablas' });
    editor.commands.insertContentAt(1, '¡');
    expect(flashedIn(editor.view.dom)?.textContent).toBe('hablas');

    vi.advanceTimersByTime(FLASH_MS);
    expect(flashedIn(editor.view.dom)).toBeNull();
  });

  test('a new flash starts its own while', async () => {
    const editor = await openedEditor();
    flash(editor, { blockId: VERBS });
    vi.advanceTimersByTime(FLASH_MS - 100);
    flash(editor, { blockId: LINE });
    vi.advanceTimersByTime(FLASH_MS - 100);
    expect(flashedIn(editor.view.dom)?.tagName).toBe('P');

    vi.advanceTimersByTime(100);
    expect(flashedIn(editor.view.dom)).toBeNull();
  });
});
