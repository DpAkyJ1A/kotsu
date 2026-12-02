'use client';

import { hasLocale, type Locale, useTranslations } from 'next-intl';

import { LOCALES } from '@/lib/user-settings';
import { Button } from '@/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { ChevronDownIcon, GlobeIcon } from '@/ui/icons';

import { LANGUAGE_NAMES } from '../core/language-names';
import { useOptimisticSetting } from '../hooks/use-optimistic-setting';
import { useVisitorLocale } from '../hooks/use-visitor-locale';

type LanguageMenuProps = { locale: Locale };

export function VisitorLanguageMenu({ locale }: LanguageMenuProps) {
  return <LanguageMenu language={useVisitorLocale(locale)} />;
}

export function AccountLanguageMenu({ locale }: LanguageMenuProps) {
  const language = useOptimisticSetting(locale, (picked) => ({
    locale: picked,
  }));
  return <LanguageMenu language={language} />;
}

type PickedLanguage = { shown: Locale; pick: (locale: Locale) => void };

function LanguageMenu({ language }: { language: PickedLanguage }) {
  const t = useTranslations('settings');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2 font-medium text-muted-foreground hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
        >
          <GlobeIcon aria-label={t('language')} className="size-4" />
          <span lang={language.shown}>{LANGUAGE_NAMES[language.shown]}</span>
          <ChevronDownIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup
          value={language.shown}
          onValueChange={(value) => {
            if (hasLocale(LOCALES, value)) language.pick(value);
          }}
        >
          {LOCALES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option} lang={option}>
              {LANGUAGE_NAMES[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
