'use client';

import type { Node } from '@tiptap/pm/model';
import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { useTranslations } from 'next-intl';

import { CopyButton } from '@/ui/copy-button';

import { CODE_COLOURS_CLASS_NAME } from './code-colours';
import { CodeLanguageMenu } from './code-language-menu';
import { ignoreThePressOffTheText } from './press-off-the-text';

export function CodeBlockView({ node, updateAttributes }: ReactNodeViewProps) {
  const t = useTranslations('docs.code');
  const code = node.textContent;
  const language = languageNameOf(node);

  return (
    <NodeViewWrapper
      data-code-block=""
      className={CODE_COLOURS_CLASS_NAME}
      onMouseDown={ignoreThePressOffTheText}
    >
      <div
        contentEditable={false}
        className="flex h-10 items-center justify-between gap-2 border-b border-border pr-1.5 pl-2"
      >
        <CodeLanguageMenu
          language={language}
          onPick={(next) => {
            updateAttributes({ language: next });
          }}
        />
        {code !== '' && (
          <CopyButton
            value={code}
            labelOf={(state) => t(`copy.${state}`)}
            withText
            className="h-7 px-2 text-xs"
          />
        )}
      </div>
      <NodeViewContent<'pre'> as="pre" />
    </NodeViewWrapper>
  );
}

function languageNameOf(node: Node) {
  const language: unknown = node.attrs.language;
  return typeof language === 'string' && language !== '' ? language : null;
}
