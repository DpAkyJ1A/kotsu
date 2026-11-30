import { useTranslations } from 'next-intl';

import { docPath } from '@/lib/doc-path';
import { ShelfDot, type useDocPlaces } from '@/modules/shelves';
import { CommandEmpty, CommandGroup, CommandItem } from '@/ui/command';
import {
  ChevronRightIcon,
  FileTextIcon,
  GlobeIcon,
  Link2OffIcon,
} from '@/ui/icons';

import { shownAddress, startsWithAScheme } from '../core/link-href';
import { HERE, type LinkTarget } from './link-picker-rows';

type Place = ReturnType<typeof useDocPlaces>[number];

type DocRowsProps = {
  query: string;
  docs: readonly Place[];
  here: string | null;
  href: string | null;
  isALinkAlready: boolean;
  onLink: (target: LinkTarget) => void;
  onOpen: (value: string) => void;
  onRemove: () => void;
};

export function DocRows({
  query,
  docs,
  here,
  href,
  isALinkAlready,
  onLink,
  onOpen,
  onRemove,
}: DocRowsProps) {
  const t = useTranslations('docs.link');
  const isAddressFirst = docs.length === 0 || startsWithAScheme(query);

  const address = href && (
    <CommandItem
      value="address"
      onSelect={() => {
        onLink({ href, text: query.trim() });
      }}
    >
      <GlobeIcon />
      <span className="truncate">
        {t('linkTo', { address: shownAddress(href) })}
      </span>
    </CommandItem>
  );

  return (
    <>
      <CommandEmpty>{t('noDocs')}</CommandEmpty>
      {isAddressFirst && address}
      {(here !== null || docs.length > 0) && (
        <CommandGroup heading={t('docs')}>
          {here !== null && (
            <CommandItem
              value={HERE}
              className="group"
              onSelect={() => {
                onOpen(HERE);
              }}
            >
              <FileTextIcon />
              <span className="min-w-0 flex-1 truncate">{here}</span>
              <span className="shrink-0 text-xs text-muted-foreground group-aria-selected:text-foreground/75">
                {t('thisDoc')}
              </span>
              <OpenTheDoc
                onOpen={() => {
                  onOpen(HERE);
                }}
              />
            </CommandItem>
          )}
          {docs.map(({ doc, shelf }) => (
            <CommandItem
              key={doc.id}
              value={doc.id}
              className="group"
              onSelect={() => {
                onLink({ href: docPath(doc.id), text: doc.title });
              }}
            >
              <FileTextIcon />
              <span className="min-w-0 flex-1 truncate">{doc.title}</span>
              <span className="flex max-w-32 shrink-0 items-center gap-1.5 text-xs text-muted-foreground group-aria-selected:text-foreground/75">
                <ShelfDot color={shelf.color} />
                <span className="truncate">{shelf.name}</span>
              </span>
              <OpenTheDoc
                onOpen={() => {
                  onOpen(doc.id);
                }}
              />
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {!isAddressFirst && address}
      {isALinkAlready && (
        <CommandItem value="remove" onSelect={onRemove}>
          <Link2OffIcon />
          {t('remove')}
        </CommandItem>
      )}
    </>
  );
}

function OpenTheDoc({ onOpen }: { onOpen: () => void }) {
  return (
    <span
      aria-hidden
      className="-my-1 -mr-1 grid size-6 shrink-0 place-items-center rounded-sm text-muted-foreground opacity-0 group-aria-selected:opacity-100 hover:bg-foreground/10"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      <ChevronRightIcon />
    </span>
  );
}
