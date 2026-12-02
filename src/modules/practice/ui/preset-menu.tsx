'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { IconButton } from '@/ui/icon-button';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
} from '@/ui/icons';

import { type Move, MOVES } from '../core/preset';
import { DeletePresetDialog } from './delete-preset-dialog';

const MOVE_ITEMS = {
  horizontal: {
    earlier: { Icon: ChevronLeftIcon, label: 'moveLeft' },
    later: { Icon: ChevronRightIcon, label: 'moveRight' },
  },
  vertical: {
    earlier: { Icon: ChevronUpIcon, label: 'moveUp' },
    later: { Icon: ChevronDownIcon, label: 'moveDown' },
  },
} as const;

type PresetMenuProps = {
  name: string;
  moves: readonly Move[];
  orientation: keyof typeof MOVE_ITEMS;
  className?: string;
  onRename: () => void;
  onMove: (move: Move) => void;
  onDelete: () => void;
};

export function PresetMenu({
  name,
  moves,
  orientation,
  className,
  onRename,
  onMove,
  onDelete,
}: PresetMenuProps) {
  const t = useTranslations('practice');
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const movesFocus = useRef(false);
  const isDeleted = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <IconButton
            ref={trigger}
            label={t('presetOptions', { name })}
            size="sm"
            className={className}
          >
            <EllipsisIcon />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          onCloseAutoFocus={(event) => {
            if (!movesFocus.current) return;
            movesFocus.current = false;
            event.preventDefault();
          }}
        >
          <DropdownMenuItem
            onSelect={() => {
              movesFocus.current = true;
              onRename();
            }}
          >
            <PencilIcon />
            {t('rename')}
          </DropdownMenuItem>
          {MOVES.map((move) => {
            const { Icon, label } = MOVE_ITEMS[orientation][move];
            return (
              <DropdownMenuItem
                key={move}
                disabled={!moves.includes(move)}
                onSelect={() => {
                  onMove(move);
                }}
              >
                <Icon />
                {t(label)}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              movesFocus.current = true;
              setIsConfirmingDelete(true);
            }}
          >
            <Trash2Icon />
            {t('delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeletePresetDialog
        name={name}
        isOpen={isConfirmingDelete}
        onOpenChange={setIsConfirmingDelete}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (isDeleted.current) onDelete();
          else trigger.current?.focus();
        }}
        onDelete={() => {
          isDeleted.current = true;
          setIsConfirmingDelete(false);
        }}
      />
    </>
  );
}
