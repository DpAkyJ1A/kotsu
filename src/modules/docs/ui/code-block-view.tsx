'use client';

import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { useTranslations } from 'next-intl';

import { CopyButton } from '@/ui/copy-button';

import { ignoreThePressOffTheText } from './press-off-the-text';

export function CodeBlockView({ node }: ReactNodeViewProps) {
  const t = useTranslations('docs.code');
  const code = node.textContent;

  return (
    <NodeViewWrapper
      data-code-block=""
      className="group/code relative"
      onMouseDown={ignoreThePressOffTheText}
    >
      <NodeViewContent<'pre'> as="pre" />
      {code !== '' && (
        <span
          contentEditable={false}
          className="absolute top-1.5 right-1.5 flex opacity-0 group-hover/code:opacity-100 has-focus-visible:opacity-100 pointer-coarse:opacity-100"
        >
          <CopyButton
            value={code}
            labelOf={(state) => t(`copy.${state}`)}
            className="bg-muted ring-1 ring-border"
          />
        </span>
      )}
    </NodeViewWrapper>
  );
}
