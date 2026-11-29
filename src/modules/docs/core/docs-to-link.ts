type Place = { doc: { id: string; title: string; shelfId: string } };

type Here = { docId: string; shelfId: string };

export function docsToLinkTo<P extends Place>(
  places: readonly P[],
  query: string,
  here: Here,
) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/);
  const matching = places.filter(
    ({ doc }) =>
      doc.id !== here.docId &&
      words.every((word) => doc.title.toLocaleLowerCase().includes(word)),
  );
  const isHere = ({ doc }: P) => doc.shelfId === here.shelfId;
  return [
    ...matching.filter(isHere),
    ...matching.filter((place) => !isHere(place)),
  ];
}
