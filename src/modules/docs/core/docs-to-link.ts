type Place = { doc: { id: string; title: string; shelfId: string } };

type Here = { docId: string; shelfId: string };

export function docsToLinkTo<P extends Place>(
  places: readonly P[],
  query: string,
  here: Here,
) {
  const words = wordsOf(query);
  const matching = places.filter(
    ({ doc }) => doc.id !== here.docId && holdsEvery(doc.title, words),
  );
  const isHere = ({ doc }: P) => doc.shelfId === here.shelfId;
  return [
    ...matching.filter(isHere),
    ...matching.filter((place) => !isHere(place)),
  ];
}

export function isAMatch(text: string, query: string) {
  return holdsEvery(text, wordsOf(query));
}

function wordsOf(query: string) {
  return query.trim().toLocaleLowerCase().split(/\s+/);
}

function holdsEvery(text: string, words: readonly string[]) {
  const lower = text.toLocaleLowerCase();
  return words.every((word) => lower.includes(word));
}
