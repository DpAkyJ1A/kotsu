'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { ShelfDot } from '@/modules/shelves';
import { Button } from '@/ui/button';
import { FileTextIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/page-header';

import type { Preset } from '../core/preset';
import { selectionOf } from '../core/selection';
import type { Setup, ShelfSet } from '../core/setup';
import { useLoadedPreset } from '../hooks/use-loaded-preset';
import { usePracticeOptions } from '../hooks/use-practice-options';
import { usePresetList } from '../hooks/use-preset-list';
import { useSelection } from '../hooks/use-selection';
import { useStartSession } from '../hooks/use-start-session';
import { PresetBar } from './preset-bar';
import { SetRow } from './set-row';
import { SetupFooter } from './setup-footer';

type PracticeSetupProps = { setup: Setup };

export function PracticeSetup({ setup }: PracticeSetupProps) {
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

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader>
        <h1 className="text-2xl font-bold tracking-tight">
          {t('nav.practice')}
        </h1>
      </PageHeader>
      {setup.shelves.length === 0 ? (
        <EmptySetup />
      ) : (
        <>
          <div className="w-full max-w-2xl px-6 pb-6">
            <PresetBar
              list={presetList}
              draft={{ sources: [...selection.sources], ...options }}
              active={preset.active}
              changed={preset.changed}
              onLoad={loadPreset}
              onSaved={preset.remember}
            />
            <p className="mb-4 text-sm text-muted-foreground">
              {t('practice.pickSets')}
            </p>
            {setup.shelves.map((shelf) => (
              <ShelfSets key={shelf.id} shelf={shelf} selection={selection} />
            ))}
          </div>
          <SetupFooter
            cards={selection.cards}
            options={options}
            isStarting={isStarting}
            onOptions={change}
            onStart={() => {
              start(selection.sources, options, preset.active?.id);
            }}
          />
        </>
      )}
    </div>
  );
}

type ShelfSetsProps = {
  shelf: ShelfSet;
  selection: ReturnType<typeof useSelection>;
};

function ShelfSets({ shelf, selection }: ShelfSetsProps) {
  const t = useTranslations('practice');
  const shelfSet = { shelfId: shelf.id };

  return (
    <div
      role="group"
      aria-label={t('sets', { name: shelf.name })}
      className="mb-4"
    >
      <ul className="grid gap-1">
        <SetRow
          name={shelf.name}
          icon={<ShelfDot color={shelf.color} className="size-3" />}
          counts={shelf.counts}
          count={selection.countOf(shelfSet)}
          onAdd={() => {
            selection.add(shelfSet, shelf.counts.cards);
          }}
          onCount={(count) => {
            selection.changeCount(shelfSet, count);
          }}
        />
        {shelf.docs.map((doc) => {
          const docSet = { itemId: doc.id };
          return (
            <SetRow
              key={doc.id}
              name={doc.title}
              icon={<FileTextIcon />}
              counts={doc.counts}
              count={selection.countOf(docSet)}
              className="ml-4"
              onAdd={() => {
                selection.add(docSet, doc.counts.cards);
              }}
              onCount={(count) => {
                selection.changeCount(docSet, count);
              }}
            />
          );
        })}
      </ul>
    </div>
  );
}

function EmptySetup() {
  const t = useTranslations('practice');

  return (
    <div className="grid justify-items-start gap-1 px-6 py-4">
      <p className="font-semibold">{t('empty')}</p>
      <p className="text-sm text-muted-foreground">{t('emptyHint')}</p>
      <Button asChild variant="secondary" className="mt-3">
        <Link href="/shelves">{t('goToShelves')}</Link>
      </Button>
    </div>
  );
}
