import { cn } from 'cn';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Button } from '@/ui/button';
import { caveat } from '@/ui/font';

import { Desk } from './desk';
import { FeatureList } from './feature-list';
import { GithubLogo } from './github-logo';
import { LandingHeader } from './landing-header';
import { REPOSITORY_URL, SIGN_IN_PATH } from './links';
import { PencilArrow } from './pencil-arrow';
import { StatusLegend } from './status-legend';

type LandingProps = {
  languageMenu: ReactNode;
  month: string;
};

export function Landing({ languageMenu, month }: LandingProps) {
  const t = useTranslations('landing');

  return (
    <div
      className={cn(
        caveat.variable,
        'flex min-h-svh flex-col overflow-x-clip desk-mat',
      )}
    >
      <LandingHeader languageMenu={languageMenu} />
      <main className="relative flex flex-1 flex-col">
        <Desk month={month} legend={<StatusLegend />}>
          <h1 className="text-[40px]/[0.96] font-extrabold tracking-[-0.045em] text-balance min-[380px]:text-[52px]/[0.96] sm:text-[68px]/[0.96] lg:text-[76px]/[0.96] xl:text-[88px]/[0.96] 2xl:text-[100px]/[0.96]">
            {t('heading')}
          </h1>
          <div className="mt-7 inline-grid w-full gap-3 text-left sm:w-auto lg:mt-9">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button asChild size="lg">
                <Link href={SIGN_IN_PATH}>{t('signIn')}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="ring-1 ring-foreground/15 ring-inset"
              >
                <a href={REPOSITORY_URL}>
                  <GithubLogo className="size-[18px]" />
                  {t('openSource')}
                </a>
              </Button>
            </div>
            <p className="flex items-end gap-1 pl-1 font-hand text-[22px]/none text-muted-foreground min-[380px]:text-[26px]/none">
              {t('freeAndOpenSource')}
              <PencilArrow direction="up-right" className="mb-2" />
            </p>
          </div>
        </Desk>
        <FeatureList />
      </main>
    </div>
  );
}
