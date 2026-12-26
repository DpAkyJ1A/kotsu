import { useTranslations } from 'next-intl';

import { TOKEN_SETUPS, type TokenAssistantId } from '../core/mcp-setup';
import { CopyField } from './copy-field';

type TokenSetupProps = {
  assistant: TokenAssistantId;
  serverUrl: string;
  token: string;
};

export function TokenSetup({ assistant, serverUrl, token }: TokenSetupProps) {
  const t = useTranslations('settings.assistants');
  const { file, text } = TOKEN_SETUPS[assistant];
  return (
    <CopyField
      label={file ? t('addToFile', { file }) : t('runInTerminal')}
      value={text({ serverUrl, token })}
    />
  );
}
