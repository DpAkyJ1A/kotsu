import type { DocAnchor } from '../core/doc-anchors';
import { ICONS } from './format-icons';

const HEADINGS = ['heading1', 'heading2', 'heading3'] as const;

export function AnchorIcon({ anchor }: { anchor: DocAnchor }) {
  const Icon = ICONS[iconOf(anchor)];
  return <Icon />;
}

function iconOf({ kind, level }: DocAnchor) {
  if (kind === 'card') return 'card';
  if (kind !== 'heading' || level === null) return 'text';
  return HEADINGS[level - 1] ?? 'text';
}
