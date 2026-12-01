'use client';

import { defaultFilter, useCommandState } from 'cmdk';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

import {
  CommandDialog,
  CommandDialogContent,
  CommandDialogTrigger,
  CommandInput,
  CommandItem,
  CommandList,
} from './command';
import { SearchIcon } from './icons';
import { Kbd } from './kbd';
import { usePageCommandsShown } from './page-commands';
import { useShortcut } from './use-shortcut';

type Palette = {
  close: () => void;
  openStep: (step: ReactNode) => void;
  finishStep: () => void;
};

const PaletteContext = createContext<Palette | null>(null);

function usePalette() {
  const palette = use(PaletteContext);
  if (!palette) throw new Error('Palette items need a CommandPalette above');
  return palette;
}

type CommandPaletteProps = {
  isApple: boolean;
  children: ReactNode;
};

export function CommandPalette({ isApple, children }: CommandPaletteProps) {
  const t = useTranslations('ui');
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<ReactNode>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const isStepFinished = useRef(false);
  const pageCommands = usePageCommandsShown();

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    setStep(null);
  }

  function leaveTheFocusToTheStep(event: Event) {
    if (!isStepFinished.current) return;
    isStepFinished.current = false;
    event.preventDefault();
  }

  function backToList(event: KeyboardEvent) {
    if (!step) return;
    event.preventDefault();
    flushSync(() => {
      setStep(null);
    });
    searchField.current?.focus();
  }

  useShortcut('KeyK', (event) => {
    event.preventDefault();
    handleOpenChange(!open);
  });

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandDialogTrigger
        data-slot="command-palette-trigger"
        aria-keyshortcuts={isApple ? 'Meta+K' : 'Control+K'}
        className="flex items-center gap-2.5 rounded-md border px-2.25 py-1.25 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:size-4"
      >
        <SearchIcon />
        {t('search')}
        <Kbd aria-hidden className="ml-auto">
          {isApple ? '⌘K' : 'Ctrl K'}
        </Kbd>
      </CommandDialogTrigger>
      <PaletteContext
        value={{
          close: () => {
            handleOpenChange(false);
          },
          openStep: setStep,
          finishStep: () => {
            isStepFinished.current = true;
            handleOpenChange(false);
          },
        }}
      >
        <CommandDialogContent
          title={t('commandPalette')}
          shouldFilter={false}
          step={step}
          onEscapeKeyDown={backToList}
          onCloseAutoFocus={leaveTheFocusToTheStep}
        >
          <CommandInput
            ref={searchField}
            placeholder={t('searchPlaceholder')}
          />
          <CommandList label={t('results')}>
            {pageCommands}
            {children}
          </CommandList>
        </CommandDialogContent>
      </PaletteContext>
    </CommandDialog>
  );
}

function useMatchesQuery(text: string, keywords?: string[]) {
  const search = usePaletteQuery();
  return !search || defaultFilter(text, search, keywords) > 0;
}

type CommandPaletteItemProps = Omit<
  ComponentProps<typeof CommandItem>,
  'value' | 'onSelect'
> & {
  value: string;
  onSelect: () => void;
};

export function CommandPaletteItem({
  value,
  onSelect,
  ...props
}: CommandPaletteItemProps) {
  const { close } = usePalette();
  const isMatch = useMatchesQuery(value, props.keywords);
  if (!isMatch) return null;

  return (
    <CommandItem
      value={value}
      onSelect={() => {
        close();
        onSelect();
      }}
      {...props}
    />
  );
}

type CommandPaletteStepItemProps = Omit<
  ComponentProps<typeof CommandItem>,
  'value' | 'onSelect'
> & {
  id: string;
  text: string;
  step: ReactNode;
};

export function CommandPaletteStepItem({
  id,
  text,
  step,
  ...props
}: CommandPaletteStepItemProps) {
  const { openStep } = usePalette();
  const isMatch = useMatchesQuery(text, props.keywords);
  if (!isMatch) return null;

  return (
    <CommandItem
      value={id}
      onSelect={() => {
        openStep(step);
      }}
      {...props}
    />
  );
}

type CommandPaletteLinkProps = {
  href: Route;
  value: string;
  children: ReactNode;
};

export function CommandPaletteLink({
  href,
  value,
  children,
}: CommandPaletteLinkProps) {
  const router = useRouter();

  return (
    <CommandPaletteItem
      value={value}
      onSelect={() => {
        router.push(href);
      }}
    >
      {children}
    </CommandPaletteItem>
  );
}

export function usePaletteQuery() {
  return useCommandState((state) => state.search);
}

export function useOpenFromPalette() {
  const router = useRouter();
  const { close } = usePalette();

  return <T extends string>(href: Route<T>) => {
    close();
    router.push(href);
  };
}

export function useFinishStep() {
  return usePalette().finishStep;
}
