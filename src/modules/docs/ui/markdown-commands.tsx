'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';

import { CommandPaletteItem } from '@/ui/command-palette';
import { CopyIcon, DownloadIcon, MarkdownIcon } from '@/ui/icons';

import type { Markdown } from '../hooks/use-markdown';
import { useUserMarkdown } from '../hooks/use-user-markdown';

type MarkdownCommandsProps = { editor: Editor; markdown: Markdown };

export function MarkdownCommands({ editor, markdown }: MarkdownCommandsProps) {
  const t = useTranslations('docs.markdown');
  const isEmpty = useUserMarkdown(editor) === '';
  const switchTo = t(markdown.isOn ? 'showText' : 'show');

  return (
    <>
      <CommandPaletteItem value={switchTo} onSelect={markdown.toggle}>
        <MarkdownIcon />
        {switchTo}
      </CommandPaletteItem>
      {!isEmpty && (
        <>
          <CommandPaletteItem value={t('copyAs')} onSelect={markdown.copy}>
            <CopyIcon />
            {t('copyAs')}
          </CommandPaletteItem>
          <CommandPaletteItem
            value={t('download')}
            onSelect={markdown.download}
          >
            <DownloadIcon />
            {t('download')}
          </CommandPaletteItem>
        </>
      )}
    </>
  );
}
