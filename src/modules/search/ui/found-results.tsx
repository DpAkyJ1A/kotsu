import type { Route } from 'next';
import { useTranslations } from 'next-intl';

import { docFindPath, docPath } from '@/lib/doc-path';
import { ShelfDot, shelfPath } from '@/modules/shelves';
import { CommandEmpty, CommandGroup, CommandItem } from '@/ui/command';
import { FileTextIcon, GalleryVerticalEndIcon } from '@/ui/icons';

import type { SearchResults, SnippetPart } from '../core/search';
import type { Found } from '../hooks/use-search';

type Open = <T extends string>(href: Route<T>) => void;

type FoundResultsProps = { found: Found; query: string; onOpen: Open };

const NOTHING_FOUND = {
  searching: 'searching',
  ready: 'nothingFound',
  failed: 'failed',
} as const;

export function FoundResults({ found, query, onOpen }: FoundResultsProps) {
  const t = useTranslations('search');
  if (found.status === 'idle') return null;
  const results = found.status === 'failed' ? null : found.results;

  return (
    <>
      <CommandEmpty>{t(NOTHING_FOUND[found.status])}</CommandEmpty>
      {results && (
        <ResultGroups results={results} query={query.trim()} onOpen={onOpen} />
      )}
    </>
  );
}

type ResultGroupsProps = {
  results: SearchResults;
  query: string;
  onOpen: Open;
};

function ResultGroups({ results, query, onOpen }: ResultGroupsProps) {
  const t = useTranslations('search');

  return (
    <>
      <CommandGroup heading={t('shelves')}>
        {results.shelves.map((shelf) => (
          <CommandItem
            key={shelf.id}
            value={shelf.id}
            onSelect={() => {
              onOpen(shelfPath(shelf.id));
            }}
          >
            <ShelfDot color={shelf.color} className="mx-0.75" />
            <span className="truncate">{shelf.name}</span>
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading={t('docs')}>
        {results.items.map((item) => (
          <CommandItem
            key={item.id}
            value={item.id}
            className="group items-start"
            onSelect={() => {
              onOpen(
                item.snippet ? docFindPath(item.id, query) : docPath(item.id),
              );
            }}
          >
            <FileTextIcon className="mt-0.5 shrink-0" />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <TitleAndPlace title={item.title} place={item.shelfName} />
              {item.snippet && <Snippet parts={item.snippet} />}
            </span>
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading={t('cards')}>
        {results.cards.map((card) => (
          <CommandItem
            key={card.id}
            value={card.id}
            className="group"
            onSelect={() => {
              onOpen(docPath(card.itemId, { blockId: card.blockId }));
            }}
          >
            <GalleryVerticalEndIcon className="shrink-0" />
            <TitleAndPlace title={card.front} place={card.docTitle} />
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}

function TitleAndPlace({ title, place }: { title: string; place: string }) {
  return (
    <span className="flex min-w-0 flex-1 items-baseline gap-2">
      <span className="truncate">{title}</span>
      <span className="ml-auto max-w-32 shrink-0 truncate text-xs text-muted-foreground group-aria-selected:text-foreground/75">
        {place}
      </span>
    </span>
  );
}

function Snippet({ parts }: { parts: SnippetPart[] }) {
  return (
    <span className="line-clamp-2 text-xs text-muted-foreground group-aria-selected:text-foreground/75">
      {parts.map((part, index) =>
        part.hit ? (
          <mark
            key={index}
            className="bg-transparent font-semibold text-foreground"
          >
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}
