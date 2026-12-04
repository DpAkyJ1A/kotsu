'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button } from '@/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import { IconButton } from '@/ui/icon-button';
import { Trash2Icon } from '@/ui/icons';

import type { ApiToken } from '../core/api-token';
import { useRevokeToken } from '../hooks/use-revoke-token';

type RevokeTokenDialogProps = { token: Pick<ApiToken, 'id' | 'name'> };

export function RevokeTokenDialog({ token }: RevokeTokenDialogProps) {
  const t = useTranslations('settings');
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const revokeToken = useRevokeToken();

  function handleRevoke() {
    startTransition(async () => {
      if (await revokeToken(token.id)) setIsOpen(false);
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <IconButton
          label={t('assistants.revoke', { name: token.name })}
          size="sm"
          className="shrink-0 text-muted-foreground hover:text-destructive"
        >
          <Trash2Icon />
        </IconButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('assistants.revokeTitle', { name: token.name })}
          </DialogTitle>
          <DialogDescription>
            {t('assistants.revokeDescription')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{t('cancel')}</Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleRevoke}
            disabled={isPending}
          >
            {t('assistants.revokeConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
