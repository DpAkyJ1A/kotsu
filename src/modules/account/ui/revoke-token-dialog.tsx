'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { Button } from '@/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/dialog';

import { useRevokeToken } from '../hooks/use-revoke-token';
import type { TokenDialogProps } from './token-dialog-props';

export function RevokeTokenDialog({
  token,
  isOpen,
  onClose,
  onCloseAutoFocus,
}: TokenDialogProps) {
  const t = useTranslations('settings');
  const [isPending, startTransition] = useTransition();
  const revokeToken = useRevokeToken();

  function handleRevoke() {
    startTransition(async () => {
      if (await revokeToken(token.id)) onClose();
    });
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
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
