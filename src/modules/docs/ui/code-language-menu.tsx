'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { Button } from '@/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { ChevronDownIcon } from '@/ui/icons';

import { CODE_LANGUAGES, codeLanguageOf } from '../core/code-languages';

const PLAIN_TEXT = '';

type CodeLanguageMenuProps = {
  language: string | null;
  onPick: (language: string | null) => void;
};

export function CodeLanguageMenu({ language, onPick }: CodeLanguageMenuProps) {
  const t = useTranslations('docs.code');
  const known = codeLanguageOf(language);
  const label = known?.label ?? language ?? t('plainText');
  const picked = known?.name ?? language ?? PLAIN_TEXT;
  const isPressedWithAPointer = useRef(false);

  const leaveTheTriggerUnfocusedAfterAPointer = (event: Event) => {
    if (isPressedWithAPointer.current) event.preventDefault();
    isPressedWithAPointer.current = false;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t('language', { name: label })}
          className="h-7 gap-1 px-2 text-xs text-muted-foreground"
        >
          {label}
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-40"
        onPointerDown={() => {
          isPressedWithAPointer.current = true;
        }}
        onCloseAutoFocus={leaveTheTriggerUnfocusedAfterAPointer}
      >
        <DropdownMenuRadioGroup
          value={picked}
          onValueChange={(name) => {
            if (name !== picked) onPick(name || null);
          }}
        >
          <DropdownMenuRadioItem value={PLAIN_TEXT}>
            {t('plainText')}
          </DropdownMenuRadioItem>
          {CODE_LANGUAGES.map(({ name, label }) => (
            <DropdownMenuRadioItem key={name} value={name}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
