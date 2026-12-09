import { Extension, type NodeViewRenderer } from '@tiptap/core';
import { CodeBlock } from '@tiptap/extension-code-block';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import type { Node } from '@tiptap/pm/model';
import { StarterKit } from '@tiptap/starter-kit';

import type { Colouring } from './apply-colour';
import { BLOCK_ID, BlockIds } from './block-ids';
import { Card } from './card';
import { CARD } from './card-parts';
import { DocLink } from './doc-link';
import { Doc } from './doc-node';
import { FIRST_LAST_COLOUR } from './last-colour';
import { tableNodes } from './table';
import { TextColour } from './text-colour';

export const HEADING_LEVELS = [1, 2, 3] as const;

export const BLOCKS_WITH_AN_ID = [
  'paragraph',
  'heading',
  'listItem',
  'taskItem',
  'blockquote',
  'codeBlock',
  CARD,
];

type DocKitOptions = {
  checklistItemLabel: (item: Node) => string;
  lastColour: () => Colouring;
  cardView: NodeViewRenderer | null;
  tableView: NodeViewRenderer | null;
  codeBlockView: NodeViewRenderer | null;
};

export const DocKit = Extension.create<DocKitOptions>({
  name: 'docKit',

  addOptions() {
    return {
      checklistItemLabel: (item) => item.textContent,
      lastColour: () => FIRST_LAST_COLOUR,
      cardView: null,
      tableView: null,
      codeBlockView: null,
    };
  },

  addExtensions() {
    const { codeBlockView } = this.options;
    return [
      Doc,
      StarterKit.configure({
        document: false,
        heading: { levels: [...HEADING_LEVELS] },
        underline: false,
        link: false,
        codeBlock: false,
      }),
      CodeBlock.extend({ addNodeView: () => codeBlockView }),
      ...tableNodes(this.options.tableView),
      TaskList,
      TaskItem.configure({
        nested: true,
        a11y: { checkboxLabel: this.options.checklistItemLabel },
      }),
      DocLink,
      TextColour.configure({ lastColour: this.options.lastColour }),
      Card.configure({ view: this.options.cardView }),
      BlockIds.configure({
        attributeName: BLOCK_ID,
        types: BLOCKS_WITH_AN_ID,
      }),
    ];
  },
});
