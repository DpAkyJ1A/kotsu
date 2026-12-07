import { Extension, type NodeViewRenderer } from '@tiptap/core';
import {
  Table as TipTapTable,
  TableCell as TipTapTableCell,
  TableHeader as TipTapTableHeader,
  TableRow,
} from '@tiptap/extension-table';
import { Plugin } from '@tiptap/pm/state';

import { isTypingInATableCell } from './table-caret';
import { withTheHeaderRowFirst } from './table-header';
import { TABLE_GROUP } from './table-parts';
import { withPlainCells } from './table-paste';
import { typeALineRuleAsText } from './table-typing';

const PLAIN_CELL = {
  content: 'paragraph',
  addAttributes: () => ({
    colspan: { default: 1, parseHTML: () => 1 },
    rowspan: { default: 1, parseHTML: () => 1 },
    colwidth: { default: null, parseHTML: () => null },
  }),
};

const PlainTables = Extension.create({
  name: 'plainTables',
  priority: 101,

  addProseMirrorPlugins: () => [
    new Plugin({
      appendTransaction: (transactions, _, state) =>
        transactions.some(({ docChanged }) => docChanged)
          ? withTheHeaderRowFirst(state)
          : null,
      props: {
        transformPastedHTML: withPlainCells,
        handleTextInput: typeALineRuleAsText,
      },
    }),
  ],
});

export function tableNodes(view: NodeViewRenderer | null) {
  return [
    TipTapTable.extend({
      group: TABLE_GROUP,
      addNodeView: () => view,
      addKeyboardShortcuts() {
        return {
          ...this.parent?.(),
          Enter: ({ editor }) =>
            isTypingInATableCell(editor.state) &&
            editor.commands.setHardBreak(),
        };
      },
    }).configure({ renderWrapper: true }),
    TableRow,
    TipTapTableHeader.extend(PLAIN_CELL).configure({
      HTMLAttributes: { scope: 'col' },
    }),
    TipTapTableCell.extend(PLAIN_CELL),
    PlainTables,
  ];
}
