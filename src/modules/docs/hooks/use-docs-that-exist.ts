import type { Editor } from '@tiptap/core';
import { useEffect } from 'react';

import { useDocPlaces } from '@/modules/shelves';

import { withDocsThatExist } from '../core/broken-links';

export function useDocsThatExist(editor: Editor | null) {
  const places = useDocPlaces();

  useEffect(() => {
    if (!editor) return;
    const docIds = new Set(places.map(({ doc }) => doc.id));
    editor.view.dispatch(withDocsThatExist(editor.state.tr, docIds));
  }, [editor, places]);
}
