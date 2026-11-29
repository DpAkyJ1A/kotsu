'use client';

import { EditorContent } from '@tiptap/react';
import { cn } from 'cn';
import type { LinkProps } from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';

import { DocBreadcrumb, DocTitle } from '@/modules/shelves';

import type { Doc } from '../core/doc';
import { useDocEditor } from '../hooks/use-doc-editor';
import { useDocSaving } from '../hooks/use-doc-saving';
import { useDocsThatExist } from '../hooks/use-docs-that-exist';
import { CardStatusesContext } from './card-statuses';
import { ConflictDialog } from './conflict-dialog';
import { DocBar } from './doc-bar';
import { DocCardCounts } from './doc-card-counts';
import { DocOutline } from './doc-outline';
import { DocSaveStatus } from './doc-save-status';
import { DOC_TEXT_CLASS_NAME } from './doc-text';
import { DocToolbar } from './doc-toolbar';
import { LinkCard } from './link-card';
import { LinkPicker } from './link-picker';
import { StorageFullBanner } from './storage-full-banner';

const BODY_CLASS_NAME = cn(
  'flex flex-1 flex-col [&_.tiptap]:flex-1 [&_.tiptap]:pb-24 [&_.tiptap]:outline-none',
  '[&_.shows-hint]:before:pointer-events-none [&_.shows-hint]:before:float-left [&_.shows-hint]:before:h-0 [&_.shows-hint]:before:text-muted-foreground [&_.shows-hint]:before:content-[attr(data-placeholder)_/_""] [&_.shows-hint]:before:[-webkit-nbsp-mode:normal]',
  DOC_TEXT_CLASS_NAME,
);

type DocEditorProps = {
  doc: Doc;
  title: string;
  place: ComponentProps<typeof DocBreadcrumb>;
  storageHref: LinkProps<string>['href'];
};

export function DocEditor({ doc, title, place, storageHref }: DocEditorProps) {
  const router = useRouter();
  const editor = useDocEditor(doc.content, (path) => {
    router.push(path);
  });
  const saving = useDocSaving(editor, doc);
  useDocsThatExist(editor);

  return (
    <CardStatusesContext value={doc.cardStatuses}>
      <div className="@container flex flex-1 flex-col">
        <DocBar
          place={<DocBreadcrumb {...place} />}
          status={
            <DocSaveStatus
              status={saving.status}
              sizeBytes={saving.sizeBytes}
              savedAt={saving.savedAt}
              editor={editor}
              storageHref={storageHref}
            />
          }
          toolbar={<DocToolbar editor={editor} />}
          outline={<DocOutline editor={editor} />}
        />
        <article className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-2 px-6 pt-6 md:**:scroll-mt-[112px]">
          {saving.status === 'storageFull' && (
            <StorageFullBanner storageHref={storageHref} />
          )}
          <DocTitle
            id={doc.id}
            title={title}
            onGoToBody={() => editor?.commands.focus('start')}
          />
          <DocCardCounts editor={editor} />
          <EditorContent editor={editor} className={BODY_CLASS_NAME} />
        </article>
        <LinkPicker
          editor={editor}
          here={{ docId: doc.id, shelfId: place.doc.shelfId }}
        />
        <LinkCard editor={editor} />
        <ConflictDialog
          isOpen={saving.isAskingAboutAConflict}
          onReload={saving.reload}
          onKeepMine={saving.keepMine}
          onDecideLater={saving.decideLater}
        />
      </div>
    </CardStatusesContext>
  );
}
