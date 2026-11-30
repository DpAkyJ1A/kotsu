import { InputRule } from '@tiptap/core';
import { Link } from '@tiptap/extension-link';
import type { MarkType, Node } from '@tiptap/pm/model';
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state';

import { docIdIn } from '@/lib/doc-path';

import { isLinkHref, linkHrefFrom, shownAddress } from './link-href';
import {
  INLINE_LEAF,
  type MarkdownLink,
  markdownLinkWithAddressAt,
} from './markdown-link-at';

export const LINK = 'link';

export const LINK_CLASS_NAME =
  'underline decoration-muted-foreground/60 underline-offset-3 hover:decoration-current';

export const DocLink = Link.extend({
  name: LINK,

  addAttributes() {
    return {
      href: {
        default: null,
        parseHTML: (element) => hrefOfThisApp(element.getAttribute('href')),
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    const href: unknown = HTMLAttributes.href;
    const isSafe = typeof href === 'string' && isLinkHref(href);
    return ['a', isSafe ? attributesOf(href) : {}, 0];
  },

  addInputRules() {
    return [
      ...(this.parent?.() ?? []),
      linkAnAddressTypedWithoutWords(this.type),
    ];
  },

  addProseMirrorPlugins() {
    return [
      linkTheMarkdownAPasteLandsIn(this.type),
      linkTheSelectionOnPaste(this.type),
    ];
  },
}).configure({
  openOnClick: false,
  autolink: false,
  linkOnPaste: false,
  markdownLinks: true,
  defaultProtocol: 'https',
  HTMLAttributes: {},
  isAllowedUri: isLinkHref,
  shouldAutoLink: () => false,
});

export function canLink(state: EditorState) {
  const type = state.schema.marks[LINK];
  const { $from, $to } = state.selection;
  return [$from, $to].every(
    ($position) =>
      type !== undefined &&
      $position.parent.inlineContent &&
      $position.parent.type.allowsMarkType(type),
  );
}

function hrefOfThisApp(href: string | null) {
  if (href === null || typeof location === 'undefined') return href;
  return linkHrefFrom(href, location.origin) ?? href;
}

function attributesOf(href: string) {
  const attributes = { href, class: LINK_CLASS_NAME };
  return docIdIn(href) === null
    ? { ...attributes, target: '_blank', rel: 'noopener noreferrer' }
    : attributes;
}

function linkTheSelectionOnPaste(type: MarkType) {
  return new Plugin({
    key: new PluginKey('linkTheSelectionOnPaste'),
    props: {
      handlePaste: (view, event) => {
        const { selection } = view.state;
        if (selection.empty || !canLink(view.state)) return false;
        const href = linkHrefFrom(
          event.clipboardData?.getData('text/plain') ?? '',
          view.dom.ownerDocument.location.origin,
        );
        if (href === null) return false;
        view.dispatch(
          view.state.tr.addMark(
            selection.from,
            selection.to,
            type.create({ href }),
          ),
        );
        return true;
      },
    },
  });
}

function linkAnAddressTypedWithoutWords(type: MarkType) {
  return new InputRule({
    find: (text) => {
      const link = markdownLinkWithAddressAt(text, text.length);
      if (link?.words !== '' || !isLinkHref(link.href)) return null;
      return {
        index: link.from,
        text: text.slice(link.from),
        data: { href: link.href },
      };
    },
    handler: ({ state, range, match }) => {
      const href: unknown = match.data?.href;
      const linked =
        typeof href === 'string'
          ? linkedText(type, state.doc, range.from, '', href)
          : null;
      if (linked === null) return null;
      state.tr.replaceWith(range.from, range.to, linked);
    },
  });
}

function linkTheMarkdownAPasteLandsIn(type: MarkType) {
  return new Plugin({
    key: new PluginKey('linkTheMarkdownAPasteLandsIn'),
    props: {
      handlePaste: (view, event) => {
        const pasted = event.clipboardData?.getData('text/plain') ?? '';
        const link = markdownLinkAroundThePaste(view.state, pasted);
        if (link === null) return false;
        const href = linkHrefFrom(
          link.href,
          view.dom.ownerDocument.location.origin,
        );
        if (href === null) return false;
        const linked = linkedText(
          type,
          view.state.doc,
          link.from,
          link.words,
          href,
        );
        if (linked === null) return false;
        view.dispatch(view.state.tr.replaceWith(link.from, link.to, linked));
        return true;
      },
    },
  });
}

function markdownLinkAroundThePaste(
  state: EditorState,
  pasted: string,
): MarkdownLink | null {
  const { $from, $to } = state.selection;
  if (pasted === '' || !$from.sameParent($to) || !canLink(state)) return null;
  const block = $from.parent;
  const before = textOf(block, 0, $from.parentOffset);
  const after = textOf(block, $to.parentOffset, block.content.size);
  const pastedEnd = before.length + pasted.length;
  const link = markdownLinkWithAddressAt(
    before + pasted + after,
    before.length,
    pastedEnd,
  );
  if (link === null) return null;
  return {
    ...link,
    from: $from.start() + link.from,
    to: $to.pos + link.to - pastedEnd,
  };
}

function textOf(block: Node, from: number, to: number) {
  return block.textBetween(from, to, undefined, INLINE_LEAF);
}

function linkedText(
  type: MarkType,
  doc: Node,
  from: number,
  words: string,
  href: string,
) {
  const link = type.create({ href });
  const marks = link.addToSet(doc.nodeAt(from)?.marks ?? []);
  if (!link.isInSet(marks)) return null;
  return type.schema.text(words === '' ? shownAddress(href) : words, marks);
}
