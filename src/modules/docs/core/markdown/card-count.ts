import { cardNodesIn } from '../cards-in-doc';
import { markdownToDoc } from './markdown-to-doc';

export function cardCountOf(markdown: string) {
  return cardNodesIn(markdownToDoc(markdown, { newId: noBlockId })).length;
}

function noBlockId() {
  return '';
}
