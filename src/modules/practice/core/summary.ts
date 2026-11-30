type ResultCounts = { gotIt: number; review: number; skipped: number };

export type SummarySet = {
  itemId: string;
  shelf: string;
  doc: string;
  counts: ResultCounts;
};

export type Summary = { counts: ResultCounts; sets: SummarySet[] };

export function summaryOf(sets: readonly SummarySet[]): Summary {
  return {
    counts: {
      gotIt: sumOf(sets, 'gotIt'),
      review: sumOf(sets, 'review'),
      skipped: sumOf(sets, 'skipped'),
    },
    sets: [...sets],
  };
}

function sumOf(sets: readonly SummarySet[], result: keyof ResultCounts) {
  return sets.reduce((sum, { counts }) => sum + counts[result], 0);
}
