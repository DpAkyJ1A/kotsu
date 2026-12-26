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

import type { ConnectedApp } from '../core/connected-app';
import { useDisconnectApp } from '../hooks/use-disconnect-app';

type DisconnectAppProps = { app: Pick<ConnectedApp, 'id' | 'name'> };

export function DisconnectApp({ app }: DisconnectAppProps) {
  const t = useTranslations('settings');
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const disconnectApp = useDisconnectApp();

  function handleDisconnect() {
    startTransition(async () => {
      if (await disconnectApp(app.id)) setIsOpen(false);
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label={t('assistants.disconnectApp', { name: app.name })}
        >
          {t('assistants.disconnect')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('assistants.disconnectTitle', { name: app.name })}
          </DialogTitle>
          <DialogDescription>
            {t('assistants.disconnectDescription', { name: app.name })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">{t('cancel')}</Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleDisconnect}
            disabled={isPending}
          >
            {t('assistants.disconnect')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
