import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { CopyField } from './copy-field';

const CONNECTORS_PAGES = {
  claude: 'https://claude.ai/customize/connectors',
  chatgpt: 'https://chatgpt.com/plugins',
};

type ConnectorStepsProps = {
  assistant: keyof typeof CONNECTORS_PAGES;
  serverUrl: string;
};

export function ConnectorSteps({ assistant, serverUrl }: ConnectorStepsProps) {
  const t = useTranslations(`settings.assistants.steps.${assistant}`);
  const tags = {
    b: (chunks: ReactNode) => (
      <strong className="font-semibold">{chunks}</strong>
    ),
    page: (chunks: ReactNode) => (
      <a
        href={CONNECTORS_PAGES[assistant]}
        target="_blank"
        rel="noreferrer"
        className="font-semibold underline underline-offset-4"
      >
        {chunks}
      </a>
    ),
  };

  return (
    <ol className="grid list-decimal gap-3 pl-5 text-sm marker:text-muted-foreground">
      <li>{t.rich('open', tags)}</li>
      <li>
        <div className="grid gap-2">
          <p>{t.rich('paste', tags)}</p>
          <CopyField label={t('address')} value={serverUrl} />
        </div>
      </li>
      <li>{t.rich('finish', tags)}</li>
    </ol>
  );
}
