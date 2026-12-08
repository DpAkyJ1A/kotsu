'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import type { MouseEvent, RefObject } from 'react';

import { IconButton } from '@/ui/icon-button';
import { Link2Icon } from '@/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

import {
  anchorOfTheBlockAt,
  type AnchorToCopy,
} from '../core/anchor-at-the-caret';
import {
  BLOCK_LINK_BUTTON_PX,
  useHoveredBlock,
} from '../hooks/use-hovered-block';

type BlockLinkButtonProps = {
  editor: Editor | null;
  frameRef: RefObject<HTMLElement | null>;
  onCopy: (anchor: AnchorToCopy) => void;
};

const LABELS = {
  heading: 'copyLinkToHeading',
  card: 'copyLinkToCard',
} as const;

export function BlockLinkButton({
  editor,
  frameRef,
  onCopy,
}: BlockLinkButtonProps) {
  const t = useTranslations('docs.link');
  const hovered = useHoveredBlock(editor, frameRef);
  if (!editor || !hovered) return null;
  const label = t(LABELS[hovered.kind]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <IconButton
          data-block-link=""
          size="sm"
          label={label}
          className="absolute text-muted-foreground"
          style={{
            top: hovered.top,
            left: hovered.left,
            width: BLOCK_LINK_BUTTON_PX,
            height: BLOCK_LINK_BUTTON_PX,
          }}
          onMouseDown={keepTheFocusInTheEditor}
          onClick={() => {
            const anchor = anchorOfTheBlockAt(
              editor.state.doc,
              editor.view.posAtDOM(hovered.firstLine, 0),
            );
            if (anchor) onCopy(anchor);
          }}
        >
          <Link2Icon />
        </IconButton>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function keepTheFocusInTheEditor(event: MouseEvent) {
  event.preventDefault();
}
