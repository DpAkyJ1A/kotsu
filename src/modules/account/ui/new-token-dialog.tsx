'use client';

import { useTranslations } from 'next-intl';
import {
  type SubmitEvent,
  type TransitionStartFunction,
  useId,
  useState,
  useTransition,
} from 'react';

import { TOKEN_SCOPES, type TokenScope } from '@/lib/token-scopes';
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
import { PlusIcon } from '@/ui/icons';
import { Input } from '@/ui/input';
import { SegmentedControl, SegmentedControlItem } from '@/ui/segmented-control';

import { TOKEN_NAME_MAX_LENGTH } from '../core/api-token';
import { useCreateToken } from '../hooks/use-create-token';
import { AssistantSetup } from './assistant-setup';
import { CopyField } from './copy-field';

export function NewTokenDialog() {
  const t = useTranslations('settings.assistants');
  const [isOpen, setIsOpen] = useState(false);
  const [raw, setRaw] = useState<string | null>(null);
  const [isCreating, startCreating] = useTransition();

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (isCreating) return;
        setRaw(null);
        setIsOpen(open);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <PlusIcon />
          {t('newToken')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        {raw ? (
          <CreatedToken raw={raw} />
        ) : (
          <NewTokenForm
            isCreating={isCreating}
            startCreating={startCreating}
            onCreated={setRaw}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type NewTokenFormProps = {
  isCreating: boolean;
  startCreating: TransitionStartFunction;
  onCreated: (raw: string) => void;
};

function NewTokenForm({
  isCreating,
  startCreating,
  onCreated,
}: NewTokenFormProps) {
  const t = useTranslations('settings');
  const nameId = useId();
  const scopeId = useId();
  const [scope, setScope] = useState<TokenScope>('read_write');
  const createToken = useCreateToken();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    if (typeof name !== 'string') return;
    startCreating(async () => {
      const raw = await createToken({ name: name.trim(), scope });
      if (raw) onCreated(raw);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{t('assistants.newTokenTitle')}</DialogTitle>
        <DialogDescription>
          {t('assistants.newTokenDescription')}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-1.5">
        <label htmlFor={nameId} className="text-sm font-semibold">
          {t('name')}
        </label>
        <Input
          id={nameId}
          name="name"
          placeholder={t('assistants.namePlaceholder')}
          required
          pattern=".*\S.*"
          maxLength={TOKEN_NAME_MAX_LENGTH}
          autoComplete="off"
          readOnly={isCreating}
        />
      </div>
      <div className="grid gap-1.5">
        <span id={scopeId} className="text-sm font-semibold">
          {t('assistants.access')}
        </span>
        <SegmentedControl
          aria-labelledby={scopeId}
          value={scope}
          disabled={isCreating}
          className="justify-self-start"
        >
          {TOKEN_SCOPES.map((option) => (
            <SegmentedControlItem
              key={option}
              value={option}
              onClick={() => {
                setScope(option);
              }}
            >
              {t(`assistants.scopes.${option}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <p className="text-xs text-muted-foreground">
          {t(`assistants.scopeHints.${scope}`)}
        </p>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost" disabled={isCreating}>
            {t('cancel')}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isCreating}>
          {t('assistants.create')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function CreatedToken({ raw }: { raw: string }) {
  const t = useTranslations('settings.assistants');

  return (
    <div className="grid min-w-0 gap-5">
      <DialogHeader>
        <DialogTitle>{t('createdTitle')}</DialogTitle>
        <DialogDescription>{t('createdDescription')}</DialogDescription>
      </DialogHeader>
      <CopyField label={t('token')} value={raw} />
      <AssistantSetup token={raw} />
      <DialogFooter>
        <DialogClose asChild>
          <Button>{t('done')}</Button>
        </DialogClose>
      </DialogFooter>
    </div>
  );
}
