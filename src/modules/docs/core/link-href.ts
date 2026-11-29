import { docIdIn, docPath } from '@/lib/doc-path';

const WEB_SCHEMES = ['http:', 'https:', 'mailto:'];
const SCHEME = /^[a-z][a-z\d+.-]*:/i;
const BARE_ADDRESS =
  /^[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}{2,}(?::\d+)?(?:[/?#]\S*)?$/u;

export function isLinkHref(href: string) {
  return docIdIn(href) !== null || isWebAddress(href);
}

export function linkHrefFrom(typed: string, origin: string) {
  const text = typed.trim();
  const address = addressIn(text);
  const url = address === null ? null : URL.parse(address, origin);
  if (url === null) return null;
  const docId =
    url.origin === origin && url.search === '' && url.hash === ''
      ? docIdIn(url.pathname)
      : null;
  if (docId !== null) return docPath(docId);
  return isWebAddress(url.href) ? url.href : null;
}

export function startsWithAScheme(text: string) {
  return SCHEME.test(text.trim());
}

export function shownAddress(href: string) {
  return href.replace(/^(?:https?:\/\/|mailto:)/, '').replace(/\/$/, '');
}

function addressIn(text: string) {
  if (text === '' || /\s/.test(text)) return null;
  if (SCHEME.test(text) || text.startsWith('/')) return text;
  return BARE_ADDRESS.test(text) ? `https://${text}` : null;
}

function isWebAddress(href: string) {
  const url = URL.parse(href);
  return url !== null && WEB_SCHEMES.includes(url.protocol);
}
