import { Extension } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import { docIdIn } from '@/lib/doc-path';

import { LINK } from './doc-link';

type DocIds = ReadonlySet<string>;

type BrokenLinksState = {
  docIds: DocIds | null;
  decorations: DecorationSet;
};

const BROKEN_LINKS = new PluginKey<BrokenLinksState>('brokenLinks');

const BROKEN_LINK_CLASS_NAME = 'text-muted-foreground line-through';

export const BrokenLinks = Extension.create({
  name: 'brokenLinks',

  addProseMirrorPlugins() {
    return [
      new Plugin<BrokenLinksState>({
        key: BROKEN_LINKS,
        state: {
          init: () => ({ docIds: null, decorations: DecorationSet.empty }),
          apply: (tr, shown, _before, state) => {
            const known: unknown = tr.getMeta(BROKEN_LINKS);
            const docIds = known instanceof Set ? known : shown.docIds;
            if (docIds === shown.docIds && !tr.docChanged) return shown;
            return { docIds, decorations: brokenLinksIn(state.doc, docIds) };
          },
        },
        props: {
          decorations: (state) => BROKEN_LINKS.getState(state)?.decorations,
        },
      }),
    ];
  },
});

export function withDocsThatExist(tr: Transaction, docIds: DocIds) {
  return tr.setMeta(BROKEN_LINKS, docIds);
}

function brokenLinksIn(doc: Node, docIds: DocIds | null) {
  if (docIds === null) return DecorationSet.empty;
  const decorations: Decoration[] = [];
  doc.descendants((node, position) => {
    const href: unknown = node.marks.find(({ type }) => type.name === LINK)
      ?.attrs.href;
    const docId = typeof href === 'string' ? docIdIn(href) : null;
    if (docId !== null && !docIds.has(docId)) {
      decorations.push(
        Decoration.inline(position, position + node.nodeSize, {
          class: BROKEN_LINK_CLASS_NAME,
        }),
      );
    }
  });
  return DecorationSet.create(doc, decorations);
}
