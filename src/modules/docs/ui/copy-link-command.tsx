'use client';

import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { useTranslations } from 'next-intl';

import { CommandGroup } from '@/ui/command';
import { CommandPaletteItem } from '@/ui/command-palette';
import { Link2Icon } from '@/ui/icons';

import {
  anchorAtTheCaret,
  type AnchorToCopy,
} from '../core/anchor-at-the-caret';
import { copyLinkLabelOf } from './copy-link-label';

type CopyLinkCommandProps = {
  editor: Editor;
  onCopy: (anchor: AnchorToCopy) => void;
};

export function CopyLinkCommand({ editor, onCopy }: CopyLinkCommandProps) {
  const t = useTranslations('docs.link');
  const anchor = useEditorState({
    editor,
    selector: (snapshot) => anchorAtTheCaret(snapshot.editor.state),
  });
  if (!anchor) return null;
  const label = t(copyLinkLabelOf(anchor));

  return (
    <CommandGroup heading={t('thisDoc')}>
      <CommandPaletteItem
        value={label}
        onSelect={() => {
          onCopy(anchor);
        }}
      >
        <Link2Icon />
        {label}
      </CommandPaletteItem>
    </CommandGroup>
  );
}
