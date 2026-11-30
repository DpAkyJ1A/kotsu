'use client';

import type { Editor, Range } from '@tiptap/core';
import type { EditorView } from '@tiptap/pm/view';
import { useEditorState } from '@tiptap/react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useState } from 'react';

import { docIdIn } from '@/lib/doc-path';
import { useDocPlaces } from '@/modules/shelves';
import { Command, CommandInput, CommandList } from '@/ui/command';
import { ChevronLeftIcon } from '@/ui/icons';
import { Popover, PopoverAnchor, PopoverContent } from '@/ui/popover';

import { anchorsIn } from '../core/doc-anchors';
import { docsToLinkTo, isAMatch } from '../core/docs-to-link';
import { hrefAt, linkTo, unlink } from '../core/link-commands';
import { linkHrefFrom } from '../core/link-href';
import { closeLinkPicker, LINK_PICKER } from '../core/link-picker';
import { AnchorRows } from './link-picker-anchors';
import { DocRows } from './link-picker-docs';
import { HERE, type LinkTarget, type OpenedDoc } from './link-picker-rows';

type Here = { docId: string; shelfId: string };

type LinkPickerProps = { editor: Editor | null; here: Here };

export function LinkPicker({ editor, here }: LinkPickerProps) {
  const range = useEditorState({
    editor,
    selector: (snapshot) =>
      snapshot.editor && LINK_PICKER.getState(snapshot.editor.state),
  });
  if (!editor || !range) return null;
  return <LinkPickerPopover editor={editor} range={range} here={here} />;
}

type LinkPickerPopoverProps = { editor: Editor; range: Range; here: Here };

function LinkPickerPopover({ editor, range, here }: LinkPickerPopoverProps) {
  const t = useTranslations('docs.link');
  const places = useDocPlaces();
  const [query, setQuery] = useState(() => typedAddressAt(editor, range));
  const [highlighted, setHighlighted] = useState('');
  const [opened, setOpened] = useState<OpenedDoc | null>(null);
  const [hereAnchors] = useState(() => anchorsIn(editor.getJSON()));
  const hereTitle =
    places.find(({ doc }) => doc.id === here.docId)?.doc.title ?? '';
  const docs = docsToLinkTo(places, query, here);
  const caret = {
    current: { getBoundingClientRect: () => rectOf(editor.view, range) },
  };

  const link = (target: LinkTarget) => {
    closeLinkPicker(editor);
    linkTo(editor, range, target);
  };
  const open = (doc: OpenedDoc) => {
    setOpened(doc);
    setQuery('');
    setHighlighted('');
  };
  const back = () => {
    setOpened(null);
    setQuery('');
    setHighlighted('');
  };
  const docToOpen = (value: string): OpenedDoc | null => {
    if (value === HERE)
      return { id: here.docId, title: hereTitle, isHere: true };
    const place = docs.find(({ doc }) => doc.id === value);
    return place
      ? { id: place.doc.id, title: place.doc.title, isHere: false }
      : null;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (opened === null) {
      const doc = docToOpen(highlighted);
      if (doc && isOpeningKey(event)) {
        event.preventDefault();
        open(doc);
      }
    } else if (query === '' && isGoingBackKey(event)) {
      event.preventDefault();
      back();
    }
  };

  return (
    <Popover
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) closeLinkPicker(editor);
      }}
    >
      <PopoverAnchor virtualRef={caret} />
      <PopoverContent
        aria-label={t('picker')}
        align="start"
        className="w-80 overflow-hidden p-0"
        onEscapeKeyDown={(event) => {
          if (opened) {
            event.preventDefault();
            back();
          } else {
            editor.commands.focus();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <Command
          label={t('picker')}
          shouldFilter={false}
          loop
          value={highlighted}
          onValueChange={setHighlighted}
          onKeyDown={onKeyDown}
        >
          {opened && (
            <button
              type="button"
              className="flex w-full items-center gap-1.5 border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&>svg]:size-3.5 [&>svg]:shrink-0"
              onClick={back}
            >
              <ChevronLeftIcon />
              <span className="truncate">{opened.title}</span>
            </button>
          )}
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={opened ? t('searchTheDoc') : t('placeholder')}
          />
          <CommandList label={t('results')} className="max-h-72">
            {opened ? (
              <AnchorRows
                doc={opened}
                query={query}
                hereAnchors={hereAnchors}
                onLink={link}
              />
            ) : (
              <DocRows
                query={query}
                docs={docs}
                here={
                  hereAnchors.length > 0 && isAMatch(hereTitle, query)
                    ? hereTitle
                    : null
                }
                href={linkHrefFrom(query, window.location.origin)}
                isALinkAlready={hrefAt(editor.state, range.from) !== null}
                onLink={link}
                onOpen={(value) => {
                  const doc = docToOpen(value);
                  if (doc) open(doc);
                }}
                onRemove={() => {
                  closeLinkPicker(editor);
                  unlink(editor, range);
                }}
              />
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function isOpeningKey(event: KeyboardEvent) {
  if (event.key === 'Tab') return !event.shiftKey;
  if (event.key !== 'ArrowRight') return false;
  const { target } = event;
  return (
    !(target instanceof HTMLInputElement) ||
    target.selectionStart === target.value.length
  );
}

function isGoingBackKey(event: KeyboardEvent) {
  return event.key === 'Backspace' || event.key === 'ArrowLeft';
}

function typedAddressAt(editor: Editor, { from }: Range) {
  const href = hrefAt(editor.state, from);
  return href !== null && docIdIn(href) === null ? href : '';
}

function rectOf(view: EditorView, { from, to }: Range) {
  const start = view.coordsAtPos(from);
  const end = view.coordsAtPos(to);
  return new DOMRect(start.left, start.top, 0, end.bottom - start.top);
}
