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
  HEADING_BUTTON_PX,
  useHoveredHeading,
} from '../hooks/use-hovered-heading';

type HeadingLinkButtonProps = {
  editor: Editor | null;
  frameRef: RefObject<HTMLElement | null>;
  onCopy: (anchor: AnchorToCopy) => void;
};

export function HeadingLinkButton({
  editor,
  frameRef,
  onCopy,
}: HeadingLinkButtonProps) {
  const t = useTranslations('docs.link');
  const hovered = useHoveredHeading(editor, frameRef);
  if (!editor || !hovered) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <IconButton
          data-heading-link=""
          size="sm"
          label={t('copyLinkToHeading')}
          className="absolute text-muted-foreground"
          style={{
            top: hovered.top,
            left: hovered.left,
            width: HEADING_BUTTON_PX,
            height: HEADING_BUTTON_PX,
          }}
          onMouseDown={keepTheFocusInTheEditor}
          onClick={() => {
            const anchor = anchorOfTheBlockAt(
              editor.state.doc,
              editor.view.posAtDOM(hovered.heading, 0),
            );
            if (anchor) onCopy(anchor);
          }}
        >
          <Link2Icon />
        </IconButton>
      </TooltipTrigger>
      <TooltipContent>{t('copyLinkToHeading')}</TooltipContent>
    </Tooltip>
  );
}

function keepTheFocusInTheEditor(event: MouseEvent) {
  event.preventDefault();
}
