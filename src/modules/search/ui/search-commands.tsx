'use client';

import { useOpenFromPalette, usePaletteQuery } from '@/ui/command-palette';

import { useSearch } from '../hooks/use-search';
import { FoundResults } from './found-results';

export function SearchCommands() {
  const query = usePaletteQuery();
  const found = useSearch(query);
  const openFromPalette = useOpenFromPalette();

  return <FoundResults found={found} query={query} onOpen={openFromPalette} />;
}
