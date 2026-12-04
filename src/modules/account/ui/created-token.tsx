'use client';

import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/dialog';
import { TriangleAlertIcon } from '@/ui/icons';

import { AssistantSetup } from './assistant-setup';
import { CopyField } from './copy-field';

type CreatedTokenProps = { title: string; raw: string };

export function CreatedToken({ title, raw }: CreatedTokenProps) {
  const t = useTranslations('settings.assistants');

  return (
    <div className="grid min-w-0 gap-5">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <DialogDescription
        asChild
        className="flex gap-2.5 rounded-xl bg-amber px-3.5 py-3 text-sm text-amber-foreground"
      >
        <div>
          <TriangleAlertIcon className="mt-0.5 size-4.5 shrink-0" />
          <p className="grid gap-0.5">
            <strong className="font-semibold">{t('createdWarning')}</strong>
            <span>{t('createdWarningHint')}</span>
          </p>
        </div>
      </DialogDescription>
      <CopyField label={t('token')} value={raw} isSecret />
      <AssistantSetup token={raw} />
      <DialogFooter>
        <DialogClose asChild>
          <Button>{t('done')}</Button>
        </DialogClose>
      </DialogFooter>
    </div>
  );
}
