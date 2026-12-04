import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Button } from '@/ui/button';
import { KotsuBee } from '@/ui/kotsu-bee';

import { GithubLogo } from './github-logo';
import { REPOSITORY_URL, SIGN_IN_PATH } from './links';

const LOGO_BEE_SIZE = 30;
const NAME = 'Kotsu';
const NAME_IN_JAPANESE = 'コツ';

type LandingHeaderProps = { languageMenu: ReactNode };

export function LandingHeader({ languageMenu }: LandingHeaderProps) {
  const t = useTranslations('landing');

  return (
    <header className="relative z-30 flex h-14 items-center gap-2 px-4 sm:h-17 sm:px-10">
      <p className="flex items-center gap-2 text-[19px] font-extrabold tracking-tight">
        <KotsuBee size={LOGO_BEE_SIZE} />
        {NAME}
        <span
          lang="ja"
          className="hidden text-[13px] font-semibold tracking-wider text-muted-foreground sm:inline"
        >
          {NAME_IN_JAPANESE}
        </span>
      </p>
      <nav className="ml-auto flex items-center gap-1">
        {languageMenu}
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="px-2 max-[379px]:hidden sm:px-3"
        >
          <a href={REPOSITORY_URL} aria-label={t('github')}>
            <GithubLogo className="size-4" />
            <span aria-hidden className="hidden sm:inline">
              {t('github')}
            </span>
          </a>
        </Button>
        <Button asChild size="sm">
          <Link href={SIGN_IN_PATH}>{t('signIn')}</Link>
        </Button>
      </nav>
    </header>
  );
}
