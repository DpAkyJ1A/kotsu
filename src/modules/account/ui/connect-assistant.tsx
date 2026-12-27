'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import type { TokenScope } from '@/lib/token-scopes';
import { Button } from '@/ui/button';
import { LoaderCircleIcon } from '@/ui/icons';

import { type ConnectRequest, isThisComputer } from '../core/connect-request';
import { assistantOfClient } from '../core/connected-app';
import { AccessSummary } from './access-summary';
import { ConnectScene } from './connect-scene';

type ConnectAssistantProps = {
  request: ConnectRequest;
  email: string;
  onAnswer: (access: TokenScope | null) => Promise<void>;
};

export function ConnectAssistant({
  request,
  email,
  onAnswer,
}: ConnectAssistantProps) {
  const t = useTranslations('connect');
  const [access, setAccess] = useState(request.access);
  const [isConnecting, startConnecting] = useTransition();
  const [isCancelling, startCancelling] = useTransition();
  const { clientId, clientName: name, returnsTo } = request;
  const isAnswering = isConnecting || isCancelling;
  const canChoose = request.access === 'read_write';
  const isLocal = isThisComputer(returnsTo);

  return (
    <div className="grid justify-items-center gap-5 text-center">
      <ConnectScene
        assistant={assistantOfClient(clientId)}
        name={name}
        access={access}
        isConnecting={isConnecting}
      />
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-balance wrap-anywhere md:text-3xl">
          {t('title', { name })}
        </h1>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {t('signedInAs', { email })}
        </p>
      </header>
      <div className="grid w-full max-w-100 gap-5">
        <AccessSummary name={name} access={access} />
        {isLocal && (
          <p className="rounded-xl bg-amber px-3.5 py-2.5 text-left text-sm text-pretty text-amber-foreground">
            {t.rich('returnsToThisComputer', {
              host: returnsTo,
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        )}
        <div className="grid justify-items-center gap-1">
          <div className="grid w-full grid-cols-2 gap-3">
            <Button
              variant="secondary"
              size="lg"
              disabled={isAnswering}
              onClick={() => {
                startCancelling(() => onAnswer(null));
              }}
            >
              {t('cancel')}
            </Button>
            <Button
              size="lg"
              disabled={isAnswering}
              className={cn('px-2', isConnecting && 'disabled:opacity-100')}
              onClick={() => {
                startConnecting(() => onAnswer(access));
              }}
            >
              {isConnecting && (
                <LoaderCircleIcon className="motion-safe:animate-spin" />
              )}
              {t(allowLabel({ isConnecting, canChoose, access }))}
            </Button>
          </div>
          {canChoose && (
            <button
              type="button"
              disabled={isAnswering}
              className="h-11 rounded-md px-3.5 text-sm font-medium text-muted-foreground underline decoration-current/45 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
              onClick={() => {
                setAccess(access === 'read' ? 'read_write' : 'read');
              }}
            >
              {t(access === 'read' ? 'letAdd' : 'onlyRead')}
            </button>
          )}
          <div
            className={cn(
              'grid text-sm text-muted-foreground',
              !canChoose && 'pt-3',
            )}
          >
            {!isLocal && (
              <p className="wrap-anywhere">
                {t('returnsTo', { host: returnsTo })}
              </p>
            )}
            <p>{t('disconnectLater')}</p>
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        {isConnecting ? t('connecting') : t(`status.${access}`, { name })}
      </p>
    </div>
  );
}

function allowLabel({
  isConnecting,
  canChoose,
  access,
}: {
  isConnecting: boolean;
  canChoose: boolean;
  access: TokenScope;
}) {
  if (isConnecting) return 'connecting';
  return canChoose && access === 'read' ? 'allowReadOnly' : 'allow';
}
