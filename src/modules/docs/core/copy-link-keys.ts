import { Extension } from '@tiptap/core';

import { anchorAtTheCaret, type AnchorToCopy } from './anchor-at-the-caret';
import { SHORTCUTS } from './formats';

type CopyLinkKeysOptions = { copy: (anchor: AnchorToCopy) => void };

export const CopyLinkKeys = Extension.create<CopyLinkKeysOptions>({
  name: 'copyLinkKeys',

  addOptions() {
    return { copy: () => undefined };
  },

  addKeyboardShortcuts() {
    return {
      [SHORTCUTS.copyLink.keys]: () => {
        const anchor = anchorAtTheCaret(this.editor.state);
        if (anchor) this.options.copy(anchor);
        return anchor !== null;
      },
    };
  },
});
