import { type Editor, Extension, type Range } from '@tiptap/core';
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import { canLink } from './doc-link';
import { SHORTCUTS } from './formats';
import { linkAround, rangeToLink } from './link-commands';

export const LINK_PICKER = new PluginKey<Range | null>('linkPicker');

const PICKED_CLASS_NAME = 'bg-accent';

export const LinkPickerPlugin = Extension.create({
  name: 'linkPicker',

  addKeyboardShortcuts() {
    return {
      [SHORTCUTS.link.keys]: () =>
        hasTextToLink(this.editor.state) && openLinkPicker(this.editor),
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<Range | null>({
        key: LINK_PICKER,
        state: {
          init: () => null,
          apply: (tr, range) => {
            const picked: unknown = tr.getMeta(LINK_PICKER);
            if (picked === null || isRange(picked)) return picked;
            return (
              range && {
                from: tr.mapping.map(range.from),
                to: tr.mapping.map(range.to),
              }
            );
          },
        },
        props: { decorations: pickedText },
      }),
    ];
  },
});

export function openLinkPicker(
  editor: Editor,
  range: Range = rangeToLink(editor.state),
) {
  if (!canLink(editor.state)) return false;
  editor.view.dispatch(editor.state.tr.setMeta(LINK_PICKER, range));
  return true;
}

export function closeLinkPicker(editor: Editor) {
  editor.view.dispatch(editor.state.tr.setMeta(LINK_PICKER, null));
}

function isRange(value: unknown): value is Range {
  return (
    typeof value === 'object' &&
    value !== null &&
    'from' in value &&
    'to' in value
  );
}

function hasTextToLink(state: EditorState) {
  const { selection } = state;
  return !selection.empty || linkAround(state) !== null;
}

function pickedText(state: EditorState) {
  const range = LINK_PICKER.getState(state);
  if (!range || range.from === range.to) return null;
  return DecorationSet.create(state.doc, [
    Decoration.inline(range.from, range.to, { class: PICKED_CLASS_NAME }),
  ]);
}
