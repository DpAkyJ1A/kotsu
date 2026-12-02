'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/ui/button';
import { PageHeader } from '@/ui/page-header';
import { useShortcut } from '@/ui/use-shortcut';

import type { Preset } from '../core/preset';
import { canMix, pickedSets, selectionOf } from '../core/selection';
import type { Setup } from '../core/setup';
import { useLoadedPreset } from '../hooks/use-loaded-preset';
import { usePracticeOptions } from '../hooks/use-practice-options';
import { usePresetList } from '../hooks/use-preset-list';
import { useSelection } from '../hooks/use-selection';
import { useStartSession } from '../hooks/use-start-session';
import { PresetBar } from './preset-bar';
import { PresetRail } from './preset-rail';
import { SessionDock } from './session-dock';
import { SessionPanel } from './session-panel';
import { ShelfSets } from './shelf-sets';

const OVERLAYS = '[role="dialog"], [role="alertdialog"], [role="menu"]';

const SIDE_COLUMN = 'w-full max-w-72 @6xl:sticky @6xl:top-6';

type PracticeSetupProps = { setup: Setup; startKeys: string };

export function PracticeSetup({ setup, startKeys }: PracticeSetupProps) {
  const t = useTranslations();
  const selection = useSelection(setup.shelves);
  const { options, change, load } = usePracticeOptions();
  const presetList = usePresetList(setup.presets);
  const preset = useLoadedPreset({
    presets: presetList.presets,
    shelves: setup.shelves,
    selection: selection.sources,
    options,
  });
  const { isStarting, start } = useStartSession();

  function loadPreset({ id, sources, mix, favourWeak }: Preset) {
    selection.replace(selectionOf(sources, setup.shelves));
    load({ mix, favourWeak });
    preset.remember(id);
  }

  const hasShelves = setup.shelves.length > 0;
  const presets = {
    list: presetList,
    draft: { sources: [...selection.sources], ...options },
    active: preset.active,
    changed: preset.changed,
    onLoad: loadPreset,
    onSaved: preset.remember,
  };
  const canStart = selection.cards > 0 && !isStarting;
  const session = {
    cards: selection.cards,
    startKeys,
    options,
    canMix: canMix(selection.sources),
    canStart,
    onOptions: change,
    onStart: () => {
      start(selection.sources, options, preset.active?.id);
    },
  };

  useShortcut('Enter', (event) => {
    if (!canStart || isInDialog(event.target)) return;
    event.preventDefault();
    session.onStart();
  });

  return (
    <div className="@container flex flex-1 flex-col">
      <PageHeader>
        <h1 className="text-2xl font-bold tracking-tight">
          {t('nav.practice')}
        </h1>
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,var(--container-2xl))_minmax(0,1fr)] items-start">
        {hasShelves ? (
          <>
            <PresetRail
              {...presets}
              className={cn(
                SIDE_COLUMN,
                'col-start-1 row-start-1 hidden justify-self-start pt-1 pl-3 @6xl:grid',
              )}
            />
            <div className="col-start-2 row-start-1 px-6 pb-6">
              <PresetBar {...presets} className="@6xl:hidden" />
              <p className="mb-4 text-sm text-muted-foreground">
                {t('practice.pickSets')}
              </p>
              {setup.shelves.map((shelf) => (
                <ShelfSets key={shelf.id} shelf={shelf} selection={selection} />
              ))}
            </div>
            <div
              className={cn(
                SIDE_COLUMN,
                'col-start-3 row-start-1 hidden justify-self-start pr-6 @6xl:block',
              )}
            >
              <SessionPanel
                {...session}
                sets={pickedSets(selection.sources, setup.shelves)}
                onRemove={selection.remove}
              />
            </div>
          </>
        ) : (
          <EmptySetup />
        )}
      </div>
      {hasShelves && (
        <SessionDock {...session} className="mt-auto @6xl:hidden" />
      )}
    </div>
  );
}

function isInDialog(target: EventTarget | null) {
  return target instanceof Element && target.closest(OVERLAYS) !== null;
}

function EmptySetup() {
  const t = useTranslations('practice');

  return (
    <div className="col-start-2 row-start-1 grid justify-items-start gap-1 px-6 py-4">
      <p className="font-semibold">{t('empty')}</p>
      <p className="text-sm text-muted-foreground">{t('emptyHint')}</p>
      <Button asChild variant="secondary" className="mt-3">
        <Link href="/shelves">{t('goToShelves')}</Link>
      </Button>
    </div>
  );
}
