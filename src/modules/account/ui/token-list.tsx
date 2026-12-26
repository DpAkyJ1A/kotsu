'use client';

import { cn } from 'cn';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { EyeIcon, PencilIcon } from '@/ui/icons';

import { type ApiToken, tokenTag } from '../core/api-token';
import { retryTokens, useTokens } from '../hooks/use-tokens';
import { LastUsed } from './last-used';
import { ListSkeleton } from './list-skeleton';
import { TokenActions } from './token-actions';

export function TokenList() {
  const t = useTranslations('settings.assistants');
  const tokens = useTokens();

  switch (tokens.status) {
    case 'loading':
      return <ListSkeleton label={t('loading')} />;
    case 'failed':
      return (
        <div role="alert" className="flex items-center gap-3 text-sm">
          <span className="text-destructive">{t('loadFailed')}</span>
          <Button variant="ghost" size="sm" onClick={retryTokens}>
            {t('tryAgain')}
          </Button>
        </div>
      );
    case 'ready':
      if (tokens.items.length === 0) {
        return <p className="text-sm text-muted-foreground">{t('empty')}</p>;
      }
      return (
        <ul className="@container divide-y rounded-xl border">
          {tokens.items.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))}
        </ul>
      );
  }
}

function TokenRow({ token }: { token: ApiToken }) {
  const t = useTranslations('settings.assistants');

  return (
    <li className="flex items-center gap-3 py-3 pr-2 pl-3">
      <AccessTile scope={token.scope} />
      <span className="grid min-w-0 flex-1 gap-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span title={token.name} className="truncate text-sm font-semibold">
            {token.name}
          </span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">
            {tokenTag(token.prefix)}
          </span>
        </span>
        <span className="flex flex-col gap-x-2 gap-y-0.5 text-xs @sm:flex-row @sm:items-center">
          <LastUsed at={token.lastUsedAt} />
          <span className="text-muted-foreground @sm:before:mr-2 @sm:before:content-['·']">
            {t(`scopes.${token.scope}`)}
          </span>
        </span>
      </span>
      <TokenActions token={token} />
    </li>
  );
}

const ACCESS_LOOK: Record<ApiToken['scope'], string> = {
  read: 'bg-slate text-slate-foreground',
  read_write: 'bg-violet text-violet-foreground',
};

function AccessTile({ scope }: Pick<ApiToken, 'scope'>) {
  return (
    <span
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-lg [&>svg]:size-4.5',
        ACCESS_LOOK[scope],
      )}
    >
      {scope === 'read_write' ? <PencilIcon /> : <EyeIcon />}
    </span>
  );
}
