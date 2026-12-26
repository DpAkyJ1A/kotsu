'use client';

import { useTranslations } from 'next-intl';

import {
  ASSISTANT_IDS,
  type AssistantId,
  signInCommands,
  TOKEN_PLACEHOLDER,
} from '../core/mcp-setup';
import { useChosenAssistant } from '../hooks/use-chosen-assistant';
import { AssistantPicker } from './assistant-picker';
import { ConnectorSteps } from './connector-steps';
import { CopyField } from './copy-field';
import { TokenSetup } from './token-setup';

type AssistantSetupProps = { serverUrl: string };

export function AssistantSetup({ serverUrl }: AssistantSetupProps) {
  const [chosen, choose] = useChosenAssistant(ASSISTANT_IDS);

  return (
    <div className="grid gap-3">
      <AssistantPicker ids={ASSISTANT_IDS} chosen={chosen} onChoose={choose} />
      <SetupOf assistant={chosen} serverUrl={serverUrl} />
    </div>
  );
}

type SetupOfProps = { assistant: AssistantId; serverUrl: string };

function SetupOf({ assistant, serverUrl }: SetupOfProps) {
  const t = useTranslations('settings.assistants');

  switch (assistant) {
    case 'claude':
    case 'chatgpt':
      return <ConnectorSteps assistant={assistant} serverUrl={serverUrl} />;
    case 'claude-code':
      return (
        <>
          <CopyField
            label={t('runInTerminal')}
            value={signInCommands(serverUrl)}
          />
          <p className="text-sm text-muted-foreground">{t('signInHint')}</p>
        </>
      );
    case 'codex':
    case 'cursor':
    case 'vscode':
    case 'gemini-cli':
    case 'devin':
      return (
        <>
          <TokenSetup
            assistant={assistant}
            serverUrl={serverUrl}
            token={TOKEN_PLACEHOLDER}
          />
          <p className="text-sm text-muted-foreground">
            {t('tokenHint', { placeholder: TOKEN_PLACEHOLDER })}
          </p>
        </>
      );
  }
}
