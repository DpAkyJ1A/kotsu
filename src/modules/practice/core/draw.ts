import type { CardStatus } from '@/lib/card-statuses';

export type Candidate = { id: string; status: CardStatus };

export type SetToDraw = { count: number; cards: readonly Candidate[] };

export type DrawOptions = {
  mix: boolean;
  favourWeak: boolean;
  seen: ReadonlySet<string>;
};

export type Random = () => number;

const WEIGHTS: Record<CardStatus, number> = {
  review: 4,
  new: 3,
  got_it: 1,
};

const SEEN_FACTOR = 0.1;

export function draw(
  sets: readonly SetToDraw[],
  options: DrawOptions,
  random: Random,
): string[] {
  const taken = new Set<string>();
  const decks = sets.map(({ count, cards }) => {
    const left = cards.filter(({ id }) => !taken.has(id));
    const picked = sample(left, count, weightFor(options), random);
    for (const id of picked) taken.add(id);
    return shuffle(picked, random);
  });
  return options.mix ? shuffle(decks.flat(), random) : decks.flat();
}

function weightFor({ favourWeak, seen }: DrawOptions) {
  return ({ id, status }: Candidate) =>
    favourWeak ? WEIGHTS[status] * (seen.has(id) ? SEEN_FACTOR : 1) : 1;
}

function sample(
  cards: readonly Candidate[],
  count: number,
  weightOf: (card: Candidate) => number,
  random: Random,
): string[] {
  return cards
    .map((card) => ({ id: card.id, key: random() ** (1 / weightOf(card)) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, count)
    .map(({ id }) => id);
}

export function shuffle<Value>(
  values: readonly Value[],
  random: Random,
): Value[] {
  return values
    .map((value) => ({ value, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ value }) => value);
}
