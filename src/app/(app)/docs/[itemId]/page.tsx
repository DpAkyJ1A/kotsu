import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { docPath } from '@/lib/doc-path';
import { settingsDialogLink } from '@/modules/account';
import { DocEditor } from '@/modules/docs';
import { loadDoc } from '@/modules/docs/loaders';
import { PracticeDocButton, PracticeDocMenuItem } from '@/modules/practice';
import { loadNavigation } from '@/modules/shelves/loaders';

async function placeOf(itemId: string) {
  const { shelves, items } = await loadNavigation();
  const item =
    items.find(({ id, kind }) => id === itemId && kind === 'doc') ?? notFound();
  const shelf = shelves.find(({ id }) => id === item.shelfId) ?? notFound();
  return { item, shelf };
}

export async function generateMetadata({
  params,
}: PageProps<'/docs/[itemId]'>): Promise<Metadata> {
  const { item } = await placeOf((await params).itemId);
  return { title: item.title };
}

export default async function DocPage({ params }: PageProps<'/docs/[itemId]'>) {
  const { itemId } = await params;
  const [{ item, shelf }, doc] = await Promise.all([
    placeOf(itemId),
    loadDoc(itemId),
  ]);

  return (
    <DocEditor
      key={doc.id}
      doc={doc}
      title={item.title}
      place={{ doc: item, shelf }}
      storageHref={settingsDialogLink(docPath(itemId), 'storage')}
      practice={
        <PracticeDocButton key="practice" itemId={itemId} color={shelf.color} />
      }
      practiceInTheMenu={<PracticeDocMenuItem key="practice" itemId={itemId} />}
    />
  );
}
