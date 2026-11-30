'use client';

import { useCurrentEditor } from '@tiptap/react';
import { use } from 'react';

import { cardCountsOf } from '../core/card-counts';
import { CardStatusesContext } from '../ui/card-statuses';
import { useEditorDoc } from './use-editor-doc';

export function useDocCardCounts() {
  const { editor } = useCurrentEditor();
  const statuses = use(CardStatusesContext);
  const doc = useEditorDoc(editor);
  return doc && cardCountsOf(doc, statuses);
}
