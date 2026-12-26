import { cn } from 'cn';
import { useFormatter, useNow, useTranslations } from 'next-intl';

import { type TokenActivity, tokenActivity } from '../core/token-activity';

const UPDATES_EVERY_MS = 60_000;

const DOT_LOOK: Record<TokenActivity, string> = {
  recent: 'bg-green-foreground ring-3 ring-green',
  idle: 'bg-muted-foreground/60',
  never: 'border border-muted-foreground',
};

export function LastUsed({ at }: { at: Date | null }) {
  const t = useTranslations('settings.assistants');
  const format = useFormatter();
  const now = useNow({ updateInterval: UPDATES_EVERY_MS });

  return (
    <span className="flex items-center gap-2 font-semibold">
      <span
        className={cn(
          'size-1.5 shrink-0 rounded-full',
          DOT_LOOK[tokenActivity(at, now)],
        )}
      />
      {at
        ? t('lastUsed', {
            when: format.relativeTime(
              at,
              Math.max(now.getTime(), at.getTime()),
            ),
          })
        : t('neverUsed')}
    </span>
  );
}
