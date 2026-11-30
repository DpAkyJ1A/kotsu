import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { DocPreview } from '@/modules/docs';
import { PracticeShelfButton } from '@/modules/practice';
import { loadSetup } from '@/modules/practice/loaders';
import { ShelfHeading, ShelfScreen } from '@/modules/shelves';
import { loadNavigation, loadShelf } from '@/modules/shelves/loaders';
import { ChevronLeftIcon } from '@/ui/icons';
import { PageHeader } from '@/ui/page-header';

type ShelfParams = PageProps<'/shelves/[shelfId]'>['params'];

async function shelfOf(params: ShelfParams) {
  const { shelfId } = await params;
  const { shelves } = await loadNavigation();
  return shelves.find(({ id }) => id === shelfId) ?? notFound();
}

export async function generateMetadata({
  params,
}: PageProps<'/shelves/[shelfId]'>): Promise<Metadata> {
  const shelf = await shelfOf(params);
  return { title: shelf.name };
}

export default async function ShelfPage({
  params,
}: PageProps<'/shelves/[shelfId]'>) {
  const { shelfId } = await params;
  const [shelf, { cardCounts, firstBlocks }, { shelves }, t] =
    await Promise.all([
      shelfOf(params),
      loadShelf(shelfId),
      loadSetup(),
      getTranslations(),
    ]);
  const practiceCounts = shelves.find(({ id }) => id === shelfId)?.counts;

  return (
    <>
      <PageHeader>
        <Link
          href="/shelves"
          aria-label={t('nav.backToShelves')}
          className="-ml-2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden [&>svg]:size-6"
        >
          <ChevronLeftIcon />
        </Link>
        <ShelfHeading shelf={shelf} />
      </PageHeader>
      <ShelfScreen
        shelfId={shelf.id}
        cardCounts={cardCounts}
        practice={
          practiceCounts && (
            <PracticeShelfButton
              shelfId={shelf.id}
              color={shelf.color}
              counts={practiceCounts}
            />
          )
        }
        previews={Object.fromEntries(
          Object.entries(firstBlocks).map(([id, blocks]) => [
            id,
            <DocPreview key={id} blocks={blocks} />,
          ]),
        )}
      />
    </>
  );
}
