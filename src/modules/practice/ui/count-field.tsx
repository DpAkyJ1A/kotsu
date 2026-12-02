'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { flushSync } from 'react-dom';

import { countFromText, keyedCount } from '../core/selection';

type CountFieldProps = {
  name: string;
  count: number;
  most: number;
  onCount: (count: number) => void;
};

export function CountField({ name, count, most, onCount }: CountFieldProps) {
  const t = useTranslations('practice');
  const [draft, setDraft] = useState<string | null>(null);

  function apply() {
    const typed = draft === null ? undefined : countFromText(draft, most);
    setDraft(null);
    if (typed !== undefined && typed !== count) onCount(typed);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      role="spinbutton"
      aria-label={t('count', { name })}
      aria-valuenow={count}
      aria-valuemin={1}
      aria-valuemax={most}
      value={draft ?? String(count)}
      className="h-7 w-9 rounded-sm bg-transparent text-center text-sm font-semibold tabular-nums outline-none hover:bg-accent focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-ring"
      onFocus={(event) => {
        event.currentTarget.select();
      }}
      onClick={(event) => {
        event.currentTarget.select();
      }}
      onChange={(event) => {
        setDraft(event.currentTarget.value);
      }}
      onBlur={apply}
      onKeyDown={(event) => {
        const typed =
          (draft === null ? undefined : countFromText(draft, most)) ?? count;
        const next = keyedCount(event.key, typed, most);
        if (next !== undefined) {
          event.preventDefault();
          setDraft(null);
          onCount(next);
        }
        if (event.key === 'Enter') flushSync(apply);
        if (event.key === 'Escape') setDraft(null);
      }}
    />
  );
}
