'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { IconButton } from '@/ui/icon-button';
import { EllipsisIcon, PencilIcon, RotateCwIcon, Trash2Icon } from '@/ui/icons';

import type { ApiToken } from '../core/api-token';
import { RegenerateTokenDialog } from './regenerate-token-dialog';
import { RenameTokenDialog } from './rename-token-dialog';
import { RevokeTokenDialog } from './revoke-token-dialog';

type OpenDialog = 'rename' | 'regenerate' | 'revoke' | null;

type TokenActionsProps = {
  token: Pick<ApiToken, 'id' | 'name' | 'createdAt'>;
};

export function TokenActions({ token }: TokenActionsProps) {
  const t = useTranslations('settings.assistants');
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function dialogProps(dialog: Exclude<OpenDialog, null>) {
    return {
      token,
      isOpen: openDialog === dialog,
      onClose: () => {
        setOpenDialog(null);
      },
      onCloseAutoFocus: (event: Event) => {
        event.preventDefault();
        trigger.current?.focus();
      },
    };
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            ref={trigger}
            label={t('actions', { name: token.name })}
            size="sm"
            className="shrink-0 text-muted-foreground"
          >
            <EllipsisIcon />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-max max-w-(--radix-dropdown-menu-content-available-width)"
          onCloseAutoFocus={(event) => {
            if (openDialog) event.preventDefault();
          }}
        >
          <DropdownMenuLabel className="font-medium">
            {t('created', { date: token.createdAt })}
          </DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => {
              setOpenDialog('rename');
            }}
          >
            <PencilIcon />
            {t('rename')}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="items-start"
            onSelect={() => {
              setOpenDialog('regenerate');
            }}
          >
            <RotateCwIcon className="mt-0.5" />
            <span className="grid">
              {t('regenerate')}
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {t('regenerateHint')}
              </span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              setOpenDialog('revoke');
            }}
          >
            <Trash2Icon />
            {t('revokeItem')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <RenameTokenDialog {...dialogProps('rename')} />
      <RegenerateTokenDialog {...dialogProps('regenerate')} />
      <RevokeTokenDialog {...dialogProps('revoke')} />
    </>
  );
}
