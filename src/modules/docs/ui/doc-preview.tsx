import type { JSONContent } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { renderToReactElement } from '@tiptap/static-renderer/pm/react';
import { cn } from 'cn';
import type { ReactNode } from 'react';

import { GalleryVerticalEndIcon } from '@/ui/icons';

import { CARD } from '../core/card-parts';
import { DocKit } from '../core/doc-kit';
import { LINK, LINK_CLASS_NAME } from '../core/doc-link';
import { previewBlocks } from '../core/preview-blocks';
import { DOC_TEXT_CLASS_NAME } from './doc-text';

type DocPreviewProps = { blocks: JSONContent[] };

export function DocPreview({ blocks }: DocPreviewProps) {
  return (
    <div
      aria-hidden
      className={cn(
        DOC_TEXT_CLASS_NAME,
        'w-2/1 origin-top-left scale-50 px-6 py-5 select-none [&>:first-child]:mt-0',
      )}
    >
      {renderToReactElement({
        extensions: [DocKit],
        content: { type: 'doc', content: previewBlocks(blocks) },
        options: {
          nodeMapping: { [CARD]: CardChip, taskItem: ChecklistItem },
          markMapping: { [LINK]: LinkText },
        },
      })}
    </div>
  );
}

type NodeProps = { node: Node; children?: ReactNode };

function LinkText({ children }: { children?: ReactNode }) {
  return <span className={LINK_CLASS_NAME}>{children}</span>;
}

function CardChip({ node }: NodeProps) {
  return (
    <div className="my-3 flex">
      <span className="flex min-w-0 items-center gap-2 rounded-full border bg-sidebar py-1 pr-4 pl-1.5 font-semibold">
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-violet text-violet-foreground">
          <GalleryVerticalEndIcon className="size-3" />
        </span>
        <span className="truncate">{node.firstChild?.textContent}</span>
      </span>
    </div>
  );
}

function ChecklistItem({ node, children }: NodeProps) {
  const isChecked = node.attrs.checked === true;
  return (
    <li data-checked={isChecked}>
      <span className="flex h-7 items-center">
        <span
          className={cn(
            'size-4 rounded-xs border',
            isChecked ? 'border-primary bg-primary' : 'border-input',
          )}
        />
      </span>
      <div>{children}</div>
    </li>
  );
}
