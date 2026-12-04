'use client';

import { useFormatter, useNow, useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { KeyIcon } from '@/ui/icons';

import type { ApiToken } from '../core/api-token';
import { retryTokens, useTokens } from '../hooks/use-tokens';
import { RevokeTokenDialog } from './revoke-token-dialog';

const UPDATES_LAST_USED_EVERY_MS = 60_000;

export function TokenList() {
  const t = useTranslations('settings.assistants');
  const tokens = useTokens();
  const now = useNow({ updateInterval: UPDATES_LAST_USED_EVERY_MS });

  switch (tokens.status) {
    case 'loading':
      return (
        <div
          role="status"
          className="h-15 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
        >
          <span className="sr-only">{t('loading')}</span>
        </div>
      );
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
      if (tokens.tokens.length === 0) {
        return <p className="text-sm text-muted-foreground">{t('empty')}</p>;
      }
      return (
        <ul className="divide-y rounded-xl border">
          {tokens.tokens.map((token) => (
            <TokenRow key={token.id} token={token} now={now} />
          ))}
        </ul>
      );
  }
}

function TokenRow({ token, now }: { token: ApiToken; now: Date }) {
  const t = useTranslations('settings.assistants');
  const lastUsed = useLastUsed(token.lastUsedAt, now);

  return (
    <li className="flex items-center gap-3 py-3 pr-2 pl-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-4.5">
        <KeyIcon />
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-sm font-semibold">{token.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {t.rich('identity', {
            prefix: token.prefix,
            scope: t(`scopes.${token.scope}`),
            prefixFont: (prefix) => <span className="font-mono">{prefix}</span>,
          })}
        </span>
        <span className="text-xs text-muted-foreground">
          {t('usage', { date: token.createdAt, lastUsed })}
        </span>
      </span>
      <RevokeTokenDialog token={token} />
    </li>
  );
}

function useLastUsed(at: Date | null, now: Date) {
  const t = useTranslations('settings.assistants');
  const format = useFormatter();
  if (!at) return t('neverUsed');

  return t('lastUsed', {
    when: format.relativeTime(at, Math.max(now.getTime(), at.getTime())),
  });
}
