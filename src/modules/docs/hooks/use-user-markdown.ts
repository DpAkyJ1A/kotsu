import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

import { userMarkdownOf } from '../core/markdown/user-markdown';

export function useUserMarkdown(editor: Editor | null) {
  const markdown = useEditorState({
    editor,
    selector: ({ editor: shown }) =>
      shown ? userMarkdownOf(shown.getJSON(), window.location.origin) : '',
  });
  return markdown ?? '';
}
