'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';

import { DropdownMenuCheckboxItem, DropdownMenuItem } from '@/ui/dropdown-menu';
import { CopyIcon, DownloadIcon, MarkdownIcon } from '@/ui/icons';

import type { Markdown } from '../hooks/use-markdown';
import { useUserMarkdown } from '../hooks/use-user-markdown';

type MarkdownMenuItemsProps = { editor: Editor | null; markdown: Markdown };

export function MarkdownMenuItems({
  editor,
  markdown,
}: MarkdownMenuItemsProps) {
  const t = useTranslations('docs.markdown');
  const isEmpty = useUserMarkdown(editor) === '';

  return (
    <>
      <DropdownMenuCheckboxItem
        checked={markdown.isOn}
        onCheckedChange={markdown.toggle}
      >
        <MarkdownIcon />
        {t('show')}
      </DropdownMenuCheckboxItem>
      <DropdownMenuItem disabled={isEmpty} onSelect={markdown.copy}>
        <CopyIcon />
        {t('copyAs')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={isEmpty} onSelect={markdown.download}>
        <DownloadIcon />
        {t('download')}
      </DropdownMenuItem>
    </>
  );
}
