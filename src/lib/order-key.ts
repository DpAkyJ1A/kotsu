import { generateKeyBetween } from 'fractional-indexing';

type Ordered = { id: string; position: string };

type Move = { id: string; after?: string | undefined };

export function keyToMove(siblings: readonly Ordered[], { id, after }: Move) {
  const others = siblings.filter((sibling) => sibling.id !== id);
  const previous =
    after === undefined
      ? null
      : others.find((sibling) => sibling.id === after)?.position;
  if (previous === undefined) return undefined;
  const next = others.find(
    (sibling) => previous === null || sibling.position > previous,
  );
  return generateKeyBetween(previous, next?.position ?? null);
}

export function movedAfter<Row extends { id: string }>(
  rows: readonly Row[],
  { id, after }: Move,
): Row[] {
  const moved = rows.find((row) => row.id === id);
  if (!moved) return [...rows];
  const others = rows.filter((row) => row.id !== id);
  const at = others.findIndex((row) => row.id === after) + 1;
  return others.toSpliced(at, 0, moved);
}
