'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { CopyIcon, DownloadIcon, MarkdownIcon } from '@/ui/icons';

import type { Markdown } from '../hooks/use-markdown';
import { useUserMarkdown } from '../hooks/use-user-markdown';

type MarkdownBarProps = { editor: Editor | null; markdown: Markdown };

export function MarkdownBar({ editor, markdown }: MarkdownBarProps) {
  const t = useTranslations('docs.markdown');
  const isEmpty = useUserMarkdown(editor) === '';

  return (
    <div data-slot="markdown-bar" className="flex h-9 items-center gap-1">
      <p className="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <MarkdownIcon className="size-5 text-muted-foreground" />
        <span className="font-semibold">{t('title')}</span>{' '}
        <span className="truncate text-muted-foreground">{t('readOnly')}</span>
      </p>
      <Button
        variant="ghost"
        size="sm"
        disabled={isEmpty}
        className="@max-xl:px-2"
        onClick={markdown.copy}
      >
        <CopyIcon className="text-muted-foreground" />
        <span className="@max-xl:sr-only">{t('copy')}</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={isEmpty}
        className="@max-xl:px-2"
        onClick={markdown.download}
      >
        <DownloadIcon className="text-muted-foreground" />
        <span className="@max-xl:sr-only">{t('download')}</span>
      </Button>
    </div>
  );
}
