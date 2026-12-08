'use client';

import { EditorContent, EditorContext } from '@tiptap/react';
import { cn } from 'cn';
import type { LinkProps } from 'next/link';
import { useRouter } from 'next/navigation';
import { type ComponentProps, type ReactNode, useRef } from 'react';

import { docLinkIn, type docPath } from '@/lib/doc-path';
import {
  DocBreadcrumb,
  DocPageMenu,
  DocTitle,
  useDocTitle,
} from '@/modules/shelves';
import { usePageCommands } from '@/ui/page-commands';

import type { Doc } from '../core/doc';
import { useCopyLink } from '../hooks/use-copy-link';
import { useDocEditor } from '../hooks/use-doc-editor';
import { useDocSaving } from '../hooks/use-doc-saving';
import { useDocsThatExist } from '../hooks/use-docs-that-exist';
import { useFindInDoc } from '../hooks/use-find-in-doc';
import { useMarkdown } from '../hooks/use-markdown';
import { useRevealAnchor } from '../hooks/use-reveal-anchor';
import { CardStatusesContext } from './card-statuses';
import { ConflictDialog } from './conflict-dialog';
import { CopyLinkContext } from './copy-link-context';
import { DocBar } from './doc-bar';
import { DocCardCounts } from './doc-card-counts';
import { DocCommands } from './doc-commands';
import { DocOutline } from './doc-outline';
import { DocSaveStatus } from './doc-save-status';
import { DOC_TEXT_CLASS_NAME } from './doc-text';
import { DocToolbar } from './doc-toolbar';
import { FindBar } from './find-bar';
import { HeadingLinkButton } from './heading-link-button';
import { LinkCard } from './link-card';
import { LinkPicker } from './link-picker';
import { MarkdownBar } from './markdown-bar';
import { MarkdownMenuItems } from './markdown-menu-items';
import { MarkdownSource } from './markdown-source';
import { MarkdownToggle } from './markdown-toggle';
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
  practice?: ReactNode;
  practiceInTheMenu?: ReactNode;
};

export function DocEditor({
  doc,
  title,
  place,
  storageHref,
  practice,
  practiceInTheMenu,
}: DocEditorProps) {
  const router = useRouter();
  const article = useRef<HTMLElement>(null);
  const copyLink = useCopyLink(doc.id);
  const editor = useDocEditor(doc.content, { goTo, copyLink });
  const reveal = useRevealAnchor(editor);
  const saving = useDocSaving(editor, doc);
  const latestTitle = useDocTitle(place.doc);
  const markdown = useMarkdown({ editor, title: latestTitle });
  const find = useFindInDoc(editor, { takesTheShortcut: !markdown.isOn });
  useDocsThatExist(editor);
  usePageCommands(
    editor && (
      <DocCommands
        editor={editor}
        markdown={markdown}
        onFind={openFind}
        onCopyLink={copyLink}
      />
    ),
  );

  function openFind() {
    markdown.turnOff();
    find.open();
  }

  function goTo(path: ReturnType<typeof docPath>) {
    const docLink = docLinkIn(path);
    if (docLink?.docId === doc.id && docLink.anchor) {
      if (window.location.pathname + window.location.hash !== path) {
        window.history.pushState(null, '', path);
      }
      reveal(docLink.anchor);
    } else {
      router.push(path);
    }
  }

  return (
    <EditorContext value={{ editor }}>
      <CardStatusesContext value={doc.cardStatuses}>
        <CopyLinkContext value={copyLink}>
          <div className="@container flex flex-1 flex-col">
            <DocBar
              place={<DocBreadcrumb {...place} />}
              viewToggle={<MarkdownToggle markdown={markdown} />}
              status={
                <DocSaveStatus
                  status={saving.status}
                  sizeBytes={saving.sizeBytes}
                  savedAt={saving.savedAt}
                  editor={editor}
                  storageHref={storageHref}
                />
              }
              toolbar={<DocToolbar editor={editor} onCopyLink={copyLink} />}
              findBar={
                find.isOpen && !markdown.isOn ? (
                  <FindBar
                    query={find.query}
                    found={find.found}
                    fieldRef={find.field}
                    onFind={find.find}
                    onStep={find.step}
                    onClose={find.close}
                  />
                ) : null
              }
              markdownBar={
                markdown.isOn ? (
                  <MarkdownBar editor={editor} markdown={markdown} />
                ) : null
              }
              outline={markdown.isOn ? null : <DocOutline editor={editor} />}
              menu={
                <DocPageMenu
                  doc={place.doc}
                  pageItems={practiceInTheMenu}
                  viewItems={
                    <MarkdownMenuItems editor={editor} markdown={markdown} />
                  }
                  onFind={openFind}
                />
              }
            />
            <article
              ref={article}
              className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col gap-2 px-6 pt-6 md:**:scroll-mt-[112px]"
            >
              {saving.status === 'storageFull' && (
                <StorageFullBanner storageHref={storageHref} />
              )}
              <DocTitle
                id={doc.id}
                title={title}
                onGoToBody={() => {
                  if (!markdown.isOn) editor?.commands.focus('start');
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 *:last:ml-auto empty:hidden">
                <DocCardCounts />
                {practice}
              </div>
              <EditorContent
                editor={editor}
                className={cn(BODY_CLASS_NAME, markdown.isOn && 'hidden')}
              />
              {markdown.isOn && <MarkdownSource editor={editor} />}
              <HeadingLinkButton
                editor={editor}
                frameRef={article}
                onCopy={copyLink}
              />
            </article>
            <LinkPicker
              editor={editor}
              here={{ docId: doc.id, shelfId: place.doc.shelfId }}
            />
            <LinkCard editor={editor} docId={doc.id} />
            <ConflictDialog
              isOpen={saving.isAskingAboutAConflict}
              onReload={saving.reload}
              onKeepMine={saving.keepMine}
              onDecideLater={saving.decideLater}
            />
          </div>
        </CopyLinkContext>
      </CardStatusesContext>
    </EditorContext>
  );
}
