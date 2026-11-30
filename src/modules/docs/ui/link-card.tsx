'use client';

import type { Editor } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { type Anchor, docLinkIn } from '@/lib/doc-path';
import { ShelfDot, useDocPlaces } from '@/modules/shelves';
import { IconButton } from '@/ui/icon-button';
import {
  CircleAlertIcon,
  CopyIcon,
  FileTextIcon,
  GlobeIcon,
  Link2OffIcon,
  PencilIcon,
} from '@/ui/icons';
import { Popover, PopoverAnchor, PopoverContent } from '@/ui/popover';
import { toast } from '@/ui/toast';

import { anchorAt, type DocAnchor } from '../core/doc-anchors';
import { linkRangeAt, unlink } from '../core/link-commands';
import { shownAddress } from '../core/link-href';
import { openLinkPicker } from '../core/link-picker';
import { useDocAnchor } from '../hooks/use-doc-anchors';
import { useHoveredLink } from '../hooks/use-hovered-link';

type LinkCardProps = { editor: Editor | null; docId: string };

export function LinkCard({ editor, docId }: LinkCardProps) {
  const t = useTranslations('docs.link');
  const hovered = useHoveredLink(editor);
  const { link } = hovered;
  if (!editor || !link) return null;

  const href = link.getAttribute('href') ?? '';
  const rangeOfTheLink = () =>
    linkRangeAt(editor.state, editor.view.posAtDOM(link, 0));
  const act = (action: () => void) => () => {
    hovered.hide();
    action();
  };

  return (
    <Popover
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) hovered.hide();
      }}
    >
      <PopoverAnchor virtualRef={{ current: link }} />
      <PopoverContent
        aria-label={t('picker')}
        align="start"
        className="flex w-auto max-w-80 items-center gap-0.5 p-1"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
        }}
        onPointerEnter={hovered.stay}
        onPointerLeave={hovered.leave}
      >
        <LinkPlace key={href} editor={editor} href={href} hereId={docId} />
        <IconButton
          size="sm"
          label={t('edit')}
          onClick={act(() => {
            const range = rangeOfTheLink();
            if (range) openLinkPicker(editor, range);
          })}
        >
          <PencilIcon />
        </IconButton>
        <IconButton
          size="sm"
          label={t('copy')}
          onClick={act(() => {
            void navigator.clipboard
              .writeText(new URL(href, window.location.origin).href)
              .then(
                () => toast(t('copied')),
                () => toast.error(t('copyFailed')),
              );
          })}
        >
          <CopyIcon />
        </IconButton>
        <IconButton
          size="sm"
          label={t('remove')}
          onClick={act(() => {
            const range = rangeOfTheLink();
            if (range) unlink(editor, range);
          })}
        >
          <Link2OffIcon />
        </IconButton>
      </PopoverContent>
    </Popover>
  );
}

type LinkPlaceProps = { editor: Editor; href: string; hereId: string };

function LinkPlace({ editor, href, hereId }: LinkPlaceProps) {
  const t = useTranslations('docs.link');
  const places = useDocPlaces();
  const docLink = docLinkIn(href);
  if (docLink === null) {
    return (
      <Place icon={<GlobeIcon />}>
        <span className="truncate">{shownAddress(href)}</span>
      </Place>
    );
  }
  const place = places.find(({ doc }) => doc.id === docLink.docId);
  if (!place) {
    return (
      <Place icon={<CircleAlertIcon />}>
        <span className="text-muted-foreground">{t('deleted')}</span>
      </Place>
    );
  }
  return (
    <Place icon={<FileTextIcon />}>
      <span className="truncate font-medium">{place.doc.title}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <ShelfDot color={place.shelf.color} />
        <span className="truncate">{place.shelf.name}</span>
      </span>
      {docLink.anchor && (
        <AnchorPlace
          editor={editor}
          docId={docLink.docId}
          anchor={docLink.anchor}
          isHere={docLink.docId === hereId}
        />
      )}
    </Place>
  );
}

type AnchorPlaceProps = {
  editor: Editor;
  docId: string;
  anchor: Anchor;
  isHere: boolean;
};

function AnchorPlace({ editor, docId, anchor, isHere }: AnchorPlaceProps) {
  const t = useTranslations('docs.link');
  const loaded = useDocAnchor(
    isHere || anchor.quote ? null : docId,
    anchor.blockId,
  );
  if (anchor.quote) {
    return (
      <span className="truncate text-xs">
        {t('quote', { quote: anchor.quote })}
      </span>
    );
  }
  if (isHere)
    return <AnchorLine found={anchorAt(editor.getJSON(), anchor.blockId)} />;
  if (loaded.status !== 'ready') return null;
  return <AnchorLine found={loaded.value} />;
}

function AnchorLine({ found }: { found: DocAnchor | null }) {
  const t = useTranslations('docs.link');
  if (!found) {
    return (
      <span className="truncate text-xs text-muted-foreground">
        {t('placeGone')}
      </span>
    );
  }
  return (
    <span className="truncate text-xs">
      {t('inTheDoc', { text: found.text })}
    </span>
  );
}

function Place({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2 px-2 text-sm [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icon}
      <span className="flex min-w-0 flex-col">{children}</span>
    </span>
  );
}
