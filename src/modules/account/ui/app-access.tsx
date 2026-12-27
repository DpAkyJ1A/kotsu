import { useTranslations } from 'next-intl';

import { TOKEN_SCOPES } from '@/lib/token-scopes';
import { Button } from '@/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { ChevronDownIcon } from '@/ui/icons';

import type { ConnectedApp } from '../core/connected-app';
import { useAppAccess } from '../hooks/use-app-access';

type AppAccessProps = { app: Pick<ConnectedApp, 'id' | 'name' | 'scope'> };

export function AppAccess({ app }: AppAccessProps) {
  const t = useTranslations('settings.assistants');
  const { shown, pick } = useAppAccess(app);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t('appAccess', {
            name: app.name,
            access: t(`scopes.${shown}`),
          })}
          className="-ml-1.5 h-6 gap-1 px-1.5 text-xs font-normal text-muted-foreground"
        >
          {t(`scopes.${shown}`)}
          <ChevronDownIcon className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuRadioGroup value={shown}>
          {TOKEN_SCOPES.map((scope) => (
            <DropdownMenuRadioItem
              key={scope}
              value={scope}
              onSelect={() => {
                pick(scope);
              }}
            >
              <span className="grid gap-0.5">
                {t(`scopes.${scope}`)}
                <span className="text-xs text-muted-foreground">
                  {t(`scopeHints.${scope}`)}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
