'use client';

import type { Editor } from '@tiptap/core';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { type CSSProperties, Fragment, type MouseEvent, useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BetweenHorizontalEndIcon,
  BetweenHorizontalStartIcon,
  BetweenVerticalEndIcon,
  BetweenVerticalStartIcon,
  EllipsisIcon,
  EllipsisVerticalIcon,
  Trash2Icon,
} from '@/ui/icons';

import {
  canDoToLine,
  doToLine,
  type Line,
  type LineAction,
  selectLine,
} from '../core/table-commands';

const GROUPS: Record<Line['kind'], LineAction[][]> = {
  row: [
    ['addRowBefore', 'addRowAfter'],
    ['moveRowUp', 'moveRowDown'],
    ['deleteRow', 'deleteTable'],
  ],
  column: [
    ['addColumnBefore', 'addColumnAfter'],
    ['moveColumnLeft', 'moveColumnRight'],
    ['deleteColumn', 'deleteTable'],
  ],
};

const ICONS: Record<LineAction, typeof Trash2Icon> = {
  addRowBefore: BetweenHorizontalStartIcon,
  addRowAfter: BetweenHorizontalEndIcon,
  moveRowUp: ArrowUpIcon,
  moveRowDown: ArrowDownIcon,
  deleteRow: Trash2Icon,
  addColumnBefore: BetweenVerticalStartIcon,
  addColumnAfter: BetweenVerticalEndIcon,
  moveColumnLeft: ArrowLeftIcon,
  moveColumnRight: ArrowRightIcon,
  deleteColumn: Trash2Icon,
  deleteTable: Trash2Icon,
};

type TableLineMenuProps = {
  editor: Editor;
  getPos: () => number | undefined;
  line: Line;
  place: { handle: CSSProperties; band: CSSProperties };
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function TableLineMenu({
  editor,
  getPos,
  line,
  place,
  isOpen,
  onOpenChange,
}: TableLineMenuProps) {
  const t = useTranslations('docs.table');
  const [canDo, setCanDo] = useState<LineAction[]>([]);
  const [isPointedAt, setIsPointedAt] = useState(false);
  const groups = GROUPS[line.kind];
  const isRow = line.kind === 'row';
  const Icon = isRow ? EllipsisVerticalIcon : EllipsisIcon;

  const lineAt = () => {
    const tablePosition = getPos();
    return tablePosition === undefined ? null : { tablePosition, line };
  };

  const openOrClose = (next: boolean) => {
    const at = lineAt();
    if (next && at) {
      selectLine(editor, at);
      setCanDo(
        groups.flat().filter((action) => canDoToLine(editor, at, action)),
      );
    }
    setIsPointedAt(false);
    onOpenChange(next);
  };

  const pointedAt = (isNow: boolean) => () => {
    setIsPointedAt(isNow);
  };

  return (
    <>
      {(isPointedAt || isOpen) && (
        <span
          aria-hidden
          contentEditable={false}
          data-line-band={line.kind}
          className="pointer-events-none absolute z-[5] rounded-xs ring-2 ring-blue-foreground/70"
          style={place.band}
        />
      )}
      <DropdownMenu open={isOpen} onOpenChange={openOrClose}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            contentEditable={false}
            aria-label={t(isRow ? 'rowMenu' : 'columnMenu')}
            className={cn(
              "absolute z-10 grid place-items-center rounded-sm border border-border bg-background text-muted-foreground shadow-xs after:absolute after:-inset-2 after:content-[''] hover:border-blue-foreground/70 hover:bg-blue hover:text-blue-foreground focus-visible:border-blue-foreground/70 data-[state=open]:border-blue-foreground/70 data-[state=open]:bg-blue data-[state=open]:text-blue-foreground",
              isRow ? 'h-6 w-3.5' : 'h-3.5 w-6',
            )}
            style={place.handle}
            onMouseDown={keepTheFocusInTheEditor}
            onMouseEnter={pointedAt(true)}
            onMouseLeave={pointedAt(false)}
            onFocus={pointedAt(true)}
            onBlur={pointedAt(false)}
          >
            <Icon className="size-3" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={isRow ? 'left' : 'top'}
          align="start"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editor.commands.focus();
          }}
        >
          {groups.map((group, index) => (
            <Fragment key={group.join()}>
              {index > 0 && <DropdownMenuSeparator />}
              {group.map((action) => {
                const ActionIcon = ICONS[action];
                return (
                  <DropdownMenuItem
                    key={action}
                    disabled={!canDo.includes(action)}
                    variant={
                      action === 'deleteTable' ? 'destructive' : 'default'
                    }
                    onSelect={() => {
                      const at = lineAt();
                      if (at) doToLine(editor, at, action);
                    }}
                  >
                    <ActionIcon />
                    {t(action)}
                  </DropdownMenuItem>
                );
              })}
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function keepTheFocusInTheEditor(event: MouseEvent) {
  event.preventDefault();
}
