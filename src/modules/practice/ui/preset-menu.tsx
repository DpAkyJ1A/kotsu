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
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
} from '@/ui/icons';

import type { Move } from '../core/preset';
import { DeletePresetDialog } from './delete-preset-dialog';

type PresetMenuProps = {
  name: string;
  moves: readonly Move[];
  className?: string;
  onRename: () => void;
  onMove: (move: Move) => void;
  onDelete: () => void;
};

export function PresetMenu({
  name,
  moves,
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
          <DropdownMenuItem
            disabled={!moves.includes('left')}
            onSelect={() => {
              onMove('left');
            }}
          >
            <ChevronLeftIcon />
            {t('moveLeft')}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!moves.includes('right')}
            onSelect={() => {
              onMove('right');
            }}
          >
            <ChevronRightIcon />
            {t('moveRight')}
          </DropdownMenuItem>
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
