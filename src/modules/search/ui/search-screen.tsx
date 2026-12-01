'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Command, CommandInput, CommandList } from '@/ui/command';

import { useSearch } from '../hooks/use-search';
import { FoundResults } from './found-results';

export function SearchScreen() {
  const t = useTranslations('search');
  const router = useRouter();
  const queryInTheAddress = useSearchParams().get('q') ?? '';
  const [query, setQuery] = useState(queryInTheAddress);
  const found = useSearch(query);

  function handleQueryChange(next: string) {
    setQuery(next);
    window.history.replaceState(null, '', searchPath(next));
  }

  return (
    <Command shouldFilter={false} label={t('title')} className="md:max-w-xl">
      <CommandInput
        value={query}
        onValueChange={handleQueryChange}
        placeholder={t('placeholder')}
      />
      {found.status === 'idle' ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">{t('hint')}</p>
      ) : (
        <CommandList
          label={t('results')}
          className="max-h-none overflow-visible"
        >
          <FoundResults
            found={found}
            query={query}
            onOpen={(href) => {
              router.push(href);
            }}
          />
        </CommandList>
      )}
    </Command>
  );
}

function searchPath(query: string) {
  return query ? `/search?${new URLSearchParams({ q: query })}` : '/search';
}
