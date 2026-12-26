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
} from '@/ui/dialog';

import { useRegenerateToken } from '../hooks/use-regenerate-token';
import { CreatedToken } from './created-token';
import type { TokenDialogProps } from './token-dialog-props';

export function RegenerateTokenDialog({
  token,
  isOpen,
  onClose,
  onCloseAutoFocus,
}: TokenDialogProps) {
  const t = useTranslations('settings');
  const [raw, setRaw] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const regenerateToken = useRegenerateToken();

  function handleRegenerate() {
    startTransition(async () => {
      setRaw(await regenerateToken(token.id));
    });
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (open || (isPending && !raw)) return;
        setRaw(null);
        onClose();
      }}
    >
      <DialogContent
        className={raw ? 'max-w-lg' : undefined}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {raw ? (
          <CreatedToken title={t('assistants.regeneratedTitle')} raw={raw} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>
                {t('assistants.regenerateTitle', { name: token.name })}
              </DialogTitle>
              <DialogDescription>
                {t('assistants.regenerateDescription')}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost" disabled={isPending}>
                  {t('cancel')}
                </Button>
              </DialogClose>
              <Button onClick={handleRegenerate} disabled={isPending}>
                {t('assistants.regenerateConfirm')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
