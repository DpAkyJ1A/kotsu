import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { CellSelection } from '@tiptap/pm/tables';
import type { EditorView } from '@tiptap/pm/view';

import { markdownToPaste, textToPaste } from './markdown/paste-content';
import { pastedMarkdown } from './markdown/pasted-markdown';
import { pastePlaceAt } from './paste-place';
import { pasteTextThenBlocks } from './paste-text-then-blocks';

export const MarkdownPaste = Extension.create({
  name: 'markdownPaste',
  priority: 101,

  addProseMirrorPlugins() {
    let isPastingAsText = false;
    return [
      new Plugin({
        props: {
          handleDOMEvents: {
            keydown: (_view, event) => {
              isPastingAsText = isPasteAsTextKeys(event);
            },
            keyup: () => {
              isPastingAsText = false;
            },
          },
          handlePaste: (view, event) =>
            !isPastingAsText && pasteMarkdown(view, event.clipboardData),
        },
      }),
    ];
  },
});

function isPasteAsTextKeys(event: KeyboardEvent) {
  return (
    event.code === 'KeyV' && event.shiftKey && (event.metaKey || event.ctrlKey)
  );
}

function pasteMarkdown(view: EditorView, clipboard: DataTransfer | null) {
  const { selection } = view.state;
  const place = pastePlaceAt(selection.$from);
  if (!clipboard || !place || selection instanceof CellSelection) return false;
  const markdown = pastedMarkdown(clipboard, place);
  if (markdown === null) return false;
  const blocks = markdownToPaste(markdown, place, {
    newId: () => crypto.randomUUID(),
    origin: view.dom.ownerDocument.location.origin,
  });
  if (blocks === null) return false;
  pasteTextThenBlocks(view, textToPaste(markdown, place), blocks);
  return true;
}
