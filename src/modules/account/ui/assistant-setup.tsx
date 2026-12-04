'use client';

import { useTranslations } from 'next-intl';

import { ASSISTANT_SETUPS } from '../core/mcp-setup';
import { useChosenAssistant } from '../hooks/use-chosen-assistant';
import { useMcpServerUrl } from '../hooks/use-mcp-server-url';
import { AssistantPicker } from './assistant-picker';
import { CopyField } from './copy-field';

type AssistantSetupProps = { token: string };

export function AssistantSetup({ token }: AssistantSetupProps) {
  const t = useTranslations('settings.assistants');
  const serverUrl = useMcpServerUrl();
  const [chosen, choose] = useChosenAssistant();
  if (!serverUrl) return null;

  const { file, text } = ASSISTANT_SETUPS[chosen];
  return (
    <div className="grid gap-3">
      <AssistantPicker chosen={chosen} onChoose={choose} />
      <CopyField
        label={file ? t('addToFile', { file }) : t('runInTerminal')}
        value={text({ serverUrl, token })}
      />
    </div>
  );
}
