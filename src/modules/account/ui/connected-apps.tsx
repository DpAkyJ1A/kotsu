'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { Button } from '@/ui/button';
import { SparklesIcon } from '@/ui/icons';

import { assistantOfClient, type ConnectedApp } from '../core/connected-app';
import {
  retryConnectedApps,
  useConnectedApps,
} from '../hooks/use-connected-apps';
import { AppAccess } from './app-access';
import { AssistantLogo } from './assistant-logo';
import { DisconnectApp } from './disconnect-app';
import { LastUsed } from './last-used';

export function ConnectedApps() {
  const t = useTranslations('settings.assistants');
  const headingId = useId();
  const apps = useConnectedApps();
  if (apps.status === 'loading') return null;
  if (apps.status === 'ready' && apps.items.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h3 id={headingId} className="text-sm font-semibold">
        {t('apps')}
      </h3>
      {apps.status === 'failed' ? (
        <div role="alert" className="flex items-center gap-3 text-sm">
          <span className="text-destructive">{t('appsLoadFailed')}</span>
          <Button variant="ghost" size="sm" onClick={retryConnectedApps}>
            {t('tryAgain')}
          </Button>
        </div>
      ) : (
        <ul className="@container divide-y rounded-xl border">
          {apps.items.map((app) => (
            <AppRow key={app.id} app={app} />
          ))}
        </ul>
      )}
    </section>
  );
}

function AppRow({ app }: { app: ConnectedApp }) {
  const t = useTranslations('settings.assistants');

  return (
    <li className="flex items-center gap-3 p-3">
      <AppLogo clientId={app.clientId} />
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span title={app.name} className="truncate text-sm font-semibold">
            {app.name}
          </span>
          {app.connectedAt && (
            <span className="text-xs text-muted-foreground">
              {t('connectedOn', { date: app.connectedAt })}
            </span>
          )}
        </span>
        <span className="flex flex-col gap-x-2 gap-y-0.5 text-xs @sm:flex-row @sm:items-center">
          <LastUsed at={app.lastUsedAt} />
          <span className="flex items-center text-muted-foreground @sm:before:mr-2 @sm:before:content-['·']">
            <AppAccess app={app} />
          </span>
        </span>
      </span>
      <DisconnectApp app={app} />
    </li>
  );
}

function AppLogo({ clientId }: Pick<ConnectedApp, 'clientId'>) {
  const assistant = assistantOfClient(clientId);

  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted [&>svg]:size-4.5">
      {assistant ? <AssistantLogo id={assistant} /> : <SparklesIcon />}
    </span>
  );
}
