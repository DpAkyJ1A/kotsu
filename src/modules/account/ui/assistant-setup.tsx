'use client';

import { useTranslations } from 'next-intl';

import { claudeCodeCommand, cursorConfig } from '../core/mcp-setup';
import { useMcpServerUrl } from '../hooks/use-mcp-server-url';
import { CopyField } from './copy-field';

type AssistantSetupProps = { token: string };

export function AssistantSetup({ token }: AssistantSetupProps) {
  const t = useTranslations('settings.assistants');
  const serverUrl = useMcpServerUrl();
  if (!serverUrl) return null;

  return (
    <div className="grid gap-4">
      <CopyField
        label={t('claudeCode')}
        value={claudeCodeCommand(serverUrl, token)}
      />
      <CopyField label={t('cursor')} value={cursorConfig(serverUrl, token)} />
    </div>
  );
}
