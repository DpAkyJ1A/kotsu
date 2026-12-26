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

import { TOKEN_ASSISTANT_IDS } from '../core/mcp-setup';
import { useChosenAssistant } from '../hooks/use-chosen-assistant';
import { useMcpServerUrl } from '../hooks/use-mcp-server-url';
import { AssistantPicker } from './assistant-picker';
import { CopyField } from './copy-field';
import { TokenSetup } from './token-setup';

type CreatedTokenProps = { title: string; raw: string };

export function CreatedToken({ title, raw }: CreatedTokenProps) {
  const t = useTranslations('settings.assistants');
  const serverUrl = useMcpServerUrl();
  const [chosen, choose] = useChosenAssistant(TOKEN_ASSISTANT_IDS);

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
      <div className="grid gap-3">
        <AssistantPicker
          ids={TOKEN_ASSISTANT_IDS}
          chosen={chosen}
          onChoose={choose}
        />
        {serverUrl && (
          <TokenSetup assistant={chosen} serverUrl={serverUrl} token={raw} />
        )}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button>{t('done')}</Button>
        </DialogClose>
      </DialogFooter>
    </div>
  );
}
