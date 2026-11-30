import { Extension } from '@tiptap/core';
import {
  type EditorState,
  Plugin,
  PluginKey,
  type Transaction,
} from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

import type { FoundAnchor } from './find-anchor';

export const FLASH_MS = 2000;

type Flash = { decorations: DecorationSet; count: number };

const ANCHOR_FLASH = new PluginKey<Flash>('anchorFlash');

const FLASH_CLASS_NAME = 'animate-anchor-flash';

const NO_FLASH = { decorations: DecorationSet.empty, count: 0 };

export const AnchorFlash = Extension.create({
  name: 'anchorFlash',

  addProseMirrorPlugins() {
    return [
      new Plugin<Flash>({
        key: ANCHOR_FLASH,
        state: {
          init: () => NO_FLASH,
          apply: (tr, flash) => {
            const found: unknown = tr.getMeta(ANCHOR_FLASH);
            if (found === null) {
              return { ...flash, decorations: DecorationSet.empty };
            }
            if (isFound(found)) {
              return {
                decorations: flashOf(tr, found),
                count: flash.count + 1,
              };
            }
            return {
              ...flash,
              decorations: flash.decorations.map(tr.mapping, tr.doc),
            };
          },
        },
        props: {
          decorations: (state) => ANCHOR_FLASH.getState(state)?.decorations,
        },
        view: endingEachFlash,
      }),
    ];
  },
});

export function withFlash(tr: Transaction, found: FoundAnchor) {
  return tr.setMeta(ANCHOR_FLASH, found);
}

export function flashedIn(root: Element) {
  return root.querySelector(`.${FLASH_CLASS_NAME}`);
}

function endingEachFlash(view: EditorView) {
  let ending: ReturnType<typeof setTimeout> | undefined;
  const endLater = () => {
    clearTimeout(ending);
    ending = setTimeout(() => {
      view.dispatch(view.state.tr.setMeta(ANCHOR_FLASH, null));
    }, FLASH_MS);
  };
  if (ANCHOR_FLASH.getState(view.state)?.decorations !== DecorationSet.empty) {
    endLater();
  }
  return {
    update: (_view: EditorView, before: EditorState) => {
      const count = ANCHOR_FLASH.getState(view.state)?.count;
      if (count !== ANCHOR_FLASH.getState(before)?.count) endLater();
    },
    destroy: () => {
      clearTimeout(ending);
    },
  };
}

function flashOf(tr: Transaction, { block, phrase }: FoundAnchor) {
  const flash = { class: FLASH_CLASS_NAME };
  return DecorationSet.create(tr.doc, [
    phrase
      ? Decoration.inline(phrase.from, phrase.to, flash)
      : Decoration.node(block.from, block.to, flash),
  ]);
}

function isFound(value: unknown): value is FoundAnchor {
  return typeof value === 'object' && value !== null && 'block' in value;
}
