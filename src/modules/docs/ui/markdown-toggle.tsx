'use client';

import { useTranslations } from 'next-intl';

import { IconButton } from '@/ui/icon-button';
import { MarkdownIcon } from '@/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

import type { Markdown } from '../hooks/use-markdown';

export function MarkdownToggle({ markdown }: { markdown: Markdown }) {
  const t = useTranslations('docs.markdown');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <IconButton
          label={t('show')}
          size="sm"
          aria-pressed={markdown.isOn}
          className="text-muted-foreground aria-pressed:bg-violet aria-pressed:text-violet-foreground aria-pressed:hover:bg-violet/80 aria-pressed:hover:text-violet-foreground"
          onClick={markdown.toggle}
        >
          <MarkdownIcon className="size-5" />
        </IconButton>
      </TooltipTrigger>
      <TooltipContent>{t('show')}</TooltipContent>
    </Tooltip>
  );
}
