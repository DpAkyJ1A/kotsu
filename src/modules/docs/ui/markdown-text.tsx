import { renderToReactElement } from '@tiptap/static-renderer/pm/react';
import { cn } from 'cn';
import type { ReactNode } from 'react';

import { DocKit } from '../core/doc-kit';
import { markdownToDoc } from '../core/markdown/markdown-to-doc';
import { DOC_TEXT_CLASS_NAME } from './doc-text';

type MarkdownTextProps = { markdown: string; className?: string };

export function MarkdownText({ markdown, className }: MarkdownTextProps) {
  return (
    <div
      className={cn(
        DOC_TEXT_CLASS_NAME,
        '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
        className,
      )}
    >
      {renderToReactElement({
        extensions: [DocKit],
        content: markdownToDoc(markdown, { newId: blockIdsUnused }),
      })}
    </div>
  );
}

export function MarkdownLine({ markdown }: { markdown: string }) {
  return renderToReactElement({
    extensions: [DocKit],
    content: markdownToDoc(markdown, { newId: blockIdsUnused }),
    options: { nodeMapping: { paragraph: LineContent } },
  });
}

function LineContent({ children }: { children?: ReactNode }) {
  return children;
}

function blockIdsUnused() {
  return '';
}
