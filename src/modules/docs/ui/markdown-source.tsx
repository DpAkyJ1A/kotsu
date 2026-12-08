'use client';

import type { Editor } from '@tiptap/core';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';

import {
  type MarkdownLine,
  markdownLines,
  type Piece,
  type Style,
} from '../core/markdown/markdown-lines';
import { useUserMarkdown } from '../hooks/use-user-markdown';

const STYLE_CLASS_NAMES: Record<Style, string> = {
  strong: 'font-bold',
  emphasis: 'italic',
  strike: 'line-through',
};

export function MarkdownSource({ editor }: { editor: Editor | null }) {
  const t = useTranslations('docs.markdown');
  const markdown = useUserMarkdown(editor);

  if (!markdown) {
    return <p className="py-3 text-muted-foreground">{t('empty')}</p>;
  }

  return (
    <pre
      role="region"
      aria-label={t('source')}
      className="pb-24 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap"
    >
      {markdownLines(markdown).map((line, index) => (
        <Fragment key={index}>
          <Line line={line} />
          {'\n'}
        </Fragment>
      ))}
    </pre>
  );
}

function Line({ line }: { line: MarkdownLine }) {
  return (
    <span
      className={cn('inline-block w-full', line.isHeading && 'font-bold')}
      style={
        line.hangs > 0
          ? {
              paddingLeft: `${String(line.hangs)}ch`,
              textIndent: `-${String(line.hangs)}ch`,
            }
          : undefined
      }
    >
      {line.pieces.map((piece, index) => (
        <span key={index} className={classNameOf(piece)}>
          {piece.text}
        </span>
      ))}
    </span>
  );
}

function classNameOf({ kind, styles }: Piece) {
  return cn(
    kind !== 'text' && 'text-muted-foreground',
    styles.map((style) => STYLE_CLASS_NAMES[style]),
  );
}
