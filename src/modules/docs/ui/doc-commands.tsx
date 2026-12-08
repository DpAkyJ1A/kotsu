'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';

import { CommandGroup, CommandShortcut } from '@/ui/command';
import { CommandPaletteItem, useFinishStep } from '@/ui/command-palette';
import { SearchIcon } from '@/ui/icons';
import { isApplePlatform, shortcutKeys } from '@/ui/shortcut';

import type { AnchorToCopy } from '../core/anchor-at-the-caret';
import type { Markdown } from '../hooks/use-markdown';
import { CopyLinkCommand } from './copy-link-command';
import { MarkdownCommands } from './markdown-commands';

type DocCommandsProps = {
  editor: Editor;
  markdown: Markdown;
  onFind: () => void;
  onCopyLink: (anchor: AnchorToCopy) => void;
};

export function DocCommands({
  editor,
  markdown,
  onFind,
  onCopyLink,
}: DocCommandsProps) {
  const t = useTranslations('docs.link');

  return (
    <CommandGroup heading={t('thisDoc')}>
      <FindCommand onFind={onFind} />
      <CopyLinkCommand editor={editor} onCopy={onCopyLink} />
      <MarkdownCommands editor={editor} markdown={markdown} />
    </CommandGroup>
  );
}

function FindCommand({ onFind }: { onFind: () => void }) {
  const t = useTranslations('docs.find');
  const finishStep = useFinishStep();
  const isApple = isApplePlatform(navigator.userAgent);
  const label = t('label');

  return (
    <CommandPaletteItem
      value={label}
      onSelect={() => {
        finishStep();
        onFind();
      }}
    >
      <SearchIcon />
      {label}
      <CommandShortcut aria-hidden>
        {shortcutKeys('Mod-f', { isApple })}
      </CommandShortcut>
    </CommandPaletteItem>
  );
}
