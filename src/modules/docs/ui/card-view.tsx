'use client';

import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type MouseEvent, type TouchEvent, use } from 'react';

import type { CardStatus } from '@/lib/card-statuses';
import { Chip } from '@/ui/chip';
import { IconButton } from '@/ui/icon-button';
import { ChevronRightIcon } from '@/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';

import { toggleTheCard } from '../core/card-commands';
import { statusOf } from '../core/card-status';
import { SHORTCUTS } from '../core/formats';
import { isOpenIn } from '../core/open-cards';
import { CardStatusesContext } from './card-statuses';
import { PlatformKeys } from './platform-keys';

const CARD_CLASS_NAME = 'relative my-3 rounded-xl border border-border p-2';

const QUESTION_AND_ANSWER_CLASS_NAME = cn(
  'py-0.5 [&_summary]:list-none [&_summary]:pr-10 [&_summary]:pl-1 [&_summary]:font-semibold',
  '[&_[data-type=detailsContent]]:mt-1.5 [&_[data-type=detailsContent]]:border-t [&_[data-type=detailsContent]]:border-dashed [&_[data-type=detailsContent]]:border-border [&_[data-type=detailsContent]]:px-1 [&_[data-type=detailsContent]]:pt-1.5',
  '[&_[data-type=detailsContent]>:first-child]:mt-0 [&_[data-type=detailsContent]>:last-child]:mb-0',
);

const STATUS_COLOURS = {
  new: 'neutral',
  review: 'amber',
  got_it: 'green',
} as const satisfies Record<CardStatus, string>;

export function CardView({
  node,
  editor,
  getPos,
  decorations,
}: ReactNodeViewProps) {
  const t = useTranslations('docs.card');
  const status = statusOf(use(CardStatusesContext), node.attrs.blockId);
  const isOpen = isOpenIn(decorations);
  const label = isOpen ? t('hide') : t('show');

  const toggle = () => {
    const position = getPos();
    if (position !== undefined) toggleTheCard(editor, position);
  };

  const blurOnATapOffTheText = ({ target }: TouchEvent) => {
    if (isOffTheText(target)) editor.view.dom.blur();
  };

  return (
    <NodeViewWrapper
      data-card=""
      className={cn(
        CARD_CLASS_NAME,
        'group/card',
        isOpen ? 'bg-background shadow-xs' : 'bg-sidebar',
      )}
      onTouchStart={blurOnATapOffTheText}
      onMouseDown={ignoreThePressOffTheText}
    >
      {node.child(0).content.size === 0 && (
        <span
          contentEditable={false}
          aria-hidden
          className="pointer-events-none absolute inset-x-2 top-2 px-1 py-0.5 font-semibold text-muted-foreground select-none"
        >
          {t('question')}
        </span>
      )}
      <NodeViewContent className={QUESTION_AND_ANSWER_CLASS_NAME} />
      <Tooltip>
        <TooltipTrigger asChild>
          <IconButton
            contentEditable={false}
            size="sm"
            label={label}
            aria-expanded={isOpen}
            className="absolute top-2 right-2 text-muted-foreground"
            onClick={toggle}
          >
            <ChevronRightIcon
              className={cn(
                'transition-transform motion-reduce:transition-none',
                isOpen && 'rotate-90',
              )}
            />
          </IconButton>
        </TooltipTrigger>
        <TooltipContent>
          {label} <PlatformKeys binding={SHORTCUTS.card.keys} />
        </TooltipContent>
      </Tooltip>
      <span
        contentEditable={false}
        className="absolute top-0 right-3.5 flex -translate-y-1/2 rounded-full bg-background"
      >
        <Chip color={STATUS_COLOURS[status]}>{t(`status.${status}`)}</Chip>
      </span>
    </NodeViewWrapper>
  );
}

function ignoreThePressOffTheText(event: MouseEvent) {
  if (isOffTheText(event.target)) event.preventDefault();
}

function isOffTheText(target: EventTarget) {
  return (
    target instanceof Element &&
    target.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'false'
  );
}
