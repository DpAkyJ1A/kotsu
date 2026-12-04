'use client';

import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useTransition } from 'react';

import { Button } from '@/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/dialog';
import { Input } from '@/ui/input';

import { TOKEN_NAME_MAX_LENGTH } from '../core/api-token';
import { useRenameToken } from '../hooks/use-rename-token';
import type { TokenDialogProps } from './token-dialog-props';

export function RenameTokenDialog({
  token,
  isOpen,
  onClose,
  onCloseAutoFocus,
}: TokenDialogProps) {
  const t = useTranslations('settings');
  const nameId = useId();
  const [isPending, startTransition] = useTransition();
  const renameToken = useRenameToken();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    if (typeof name !== 'string') return;
    startTransition(async () => {
      if (await renameToken(token.id, name.trim())) onClose();
    });
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <form onSubmit={handleSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t('assistants.renameTitle')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-1.5">
            <label htmlFor={nameId} className="text-sm font-semibold">
              {t('name')}
            </label>
            <Input
              id={nameId}
              name="name"
              defaultValue={token.name}
              required
              pattern=".*\S.*"
              maxLength={TOKEN_NAME_MAX_LENGTH}
              autoComplete="off"
              readOnly={isPending}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">{t('cancel')}</Button>
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {t('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
