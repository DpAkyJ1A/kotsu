'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { useMcpServerUrl } from '../hooks/use-mcp-server-url';
import { AssistantSetup } from './assistant-setup';
import { ConnectedApps } from './connected-apps';
import { CopyField } from './copy-field';
import { NewTokenDialog } from './new-token-dialog';
import { TokenList } from './token-list';

export function AssistantsSettings() {
  const t = useTranslations('settings.assistants');
  const serverUrl = useMcpServerUrl();
  const tokensId = useId();
  const setupId = useId();

  return (
    <div className="grid gap-8">
      {serverUrl && <CopyField label={t('serverUrl')} value={serverUrl} />}
      <ConnectedApps />
      <section aria-labelledby={tokensId} className="grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 id={tokensId} className="text-sm font-semibold">
            {t('tokens')}
          </h3>
          <NewTokenDialog />
        </div>
        <TokenList />
      </section>
      <section aria-labelledby={setupId} className="grid gap-3">
        <h3 id={setupId} className="text-sm font-semibold">
          {t('setup')}
        </h3>
        {serverUrl && <AssistantSetup serverUrl={serverUrl} />}
      </section>
    </div>
  );
}
