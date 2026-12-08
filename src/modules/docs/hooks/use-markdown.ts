import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { saveFile } from '@/lib/save-file';
import { toast } from '@/ui/toast';

import { userMarkdownOf } from '../core/markdown/user-markdown';
import { markdownFileNameOf } from '../core/markdown-file-name';

type UseMarkdownOptions = { editor: Editor | null; title: string };

export type Markdown = ReturnType<typeof useMarkdown>;

export function useMarkdown({ editor, title }: UseMarkdownOptions) {
  const t = useTranslations('docs.markdown');
  const [isOn, setIsOn] = useState(false);

  function markdownNow() {
    if (!editor) return '';
    return userMarkdownOf(editor.getJSON(), window.location.origin);
  }

  return {
    isOn,
    toggle: () => {
      setIsOn((wasOn) => !wasOn);
    },
    turnOff: () => {
      setIsOn(false);
    },
    copy: () => {
      void putOnTheClipboard(markdownNow()).then(
        () => toast(t('copied')),
        () => toast.error(t('copyFailed')),
      );
    },
    download: () => {
      saveFile(
        new File([markdownNow()], markdownFileNameOf(title), {
          type: 'text/markdown;charset=utf-8',
        }),
      );
    },
  };
}

async function putOnTheClipboard(text: string) {
  await navigator.clipboard.writeText(text);
}
