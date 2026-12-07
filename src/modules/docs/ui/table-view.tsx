'use client';

import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
  useEditorState,
} from '@tiptap/react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { TOUCH_SCREEN, useMediaQuery } from '@/ui/use-media-query';

import { cellAtTheCaret, type CellIndex } from '../core/table-caret';
import {
  addColumnAtTheEnd,
  addRowAtTheEnd,
  type Line,
} from '../core/table-commands';
import { useCellHover } from '../hooks/use-cell-hover';
import { useLinePlaces } from '../hooks/use-line-places';
import { useScrollEdges } from '../hooks/use-scroll-edges';
import { TableEdgeButton } from './table-edge-button';
import { TableLineMenu } from './table-line-menu';

type OpenMenu = { kind: Line['kind']; cell: CellIndex };

export function TableView({ editor, getPos, node }: ReactNodeViewProps) {
  const t = useTranslations('docs.table');
  const isTouch = useMediaQuery(TOUCH_SCREEN);
  const scroller = useRef<HTMLDivElement>(null);
  const hover = useCellHover();
  const caret = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const position = getPos();
      return position === undefined
        ? null
        : cellAtTheCaret(current.state, position);
    },
  });
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const cell = menu?.cell ?? (isTouch ? caret : hover.cell);
  const places = useLinePlaces(scroller, cell, node);
  const edges = useScrollEdges(scroller);

  const menuOf = (kind: Line['kind']) => (isOpen: boolean) => {
    setMenu(isOpen && cell ? { kind, cell } : null);
  };

  const atTheEnd = (add: typeof addRowAtTheEnd) => () => {
    const position = getPos();
    if (position !== undefined) add(editor, position);
  };

  return (
    <NodeViewWrapper
      className="group/table relative mt-5 mb-7 w-fit max-w-[calc(100%-1.25rem)]"
      data-active={cell === null ? undefined : ''}
      onMouseMove={hover.onMouseMove}
      onMouseLeave={hover.onMouseLeave}
    >
      <div ref={scroller} className="relative overflow-x-auto">
        <NodeViewContent<'table'> as="table" />
      </div>
      <ScrollFade side="start" isShown={!edges.atStart} />
      <ScrollFade side="end" isShown={!edges.atEnd} />
      {cell && places && (
        <TableLineMenu
          editor={editor}
          getPos={getPos}
          line={{ kind: 'row', index: cell.row }}
          place={places.row}
          isOpen={menu?.kind === 'row'}
          onOpenChange={menuOf('row')}
        />
      )}
      {cell && places?.column && (
        <TableLineMenu
          editor={editor}
          getPos={getPos}
          line={{ kind: 'column', index: cell.column }}
          place={places.column}
          isOpen={menu?.kind === 'column'}
          onOpenChange={menuOf('column')}
        />
      )}
      <TableEdgeButton
        label={t('addColumn')}
        side="right"
        onClick={atTheEnd(addColumnAtTheEnd)}
      />
      <TableEdgeButton
        label={t('addRow')}
        side="bottom"
        onClick={atTheEnd(addRowAtTheEnd)}
      />
    </NodeViewWrapper>
  );
}

function ScrollFade({
  side,
  isShown,
}: {
  side: 'start' | 'end';
  isShown: boolean;
}) {
  return (
    <span
      aria-hidden
      contentEditable={false}
      className={cn(
        'pointer-events-none absolute top-0 bottom-0 w-8 from-background to-transparent transition-opacity motion-reduce:transition-none',
        side === 'start' ? 'left-0 bg-linear-to-r' : 'right-0 bg-linear-to-l',
        isShown ? 'opacity-100' : 'opacity-0',
      )}
    />
  );
}
