export type Style = 'strong' | 'emphasis' | 'strike';

export type Piece = {
  text: string;
  kind: 'text' | 'marker' | 'address';
  styles: readonly Style[];
};

export type MarkdownLine = {
  pieces: readonly Piece[];
  hangs: number;
  isHeading: boolean;
};

type OpenFence = { marks: string; prefix: string };

type Rule = {
  pattern: RegExp;
  read: (match: RegExpExecArray, styles: readonly Style[]) => Piece[];
};

const LEAD =
  /^(?:[ \t]*>[ \t]?)*[ \t]*(?:(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$)(?:\[[ xX]\](?:[ \t]+|$))?)?/;
const LIST_MARKER =
  /(?:[-*+]|\d{1,9}[.)])(?:[ \t]+|$)(?:\[[ xX]\](?:[ \t]+|$))?$/;
const FENCE = /^(`{3,}(?!.*`)|~{3,})/;
const CLOSING_FENCE = /^(`{3,}|~{3,})[ \t]*$/;
const HEADING = /^#{1,6}(?:[ \t]+|$)/;
const THEMATIC_BREAK = /^(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const TABLE_DIVIDER = /^\|(?:[ \t]*:?-+:?[ \t]*\|)+$/;
const ESCAPE_OR_PIPE = /\\.|\|/g;
const EDGE_SPACES = /^([ \t]*)(.*?)([ \t]*)$/;
const RULE_OPENERS = new Set(['\\', '`', '<', '[', '*', '_', '~']);

const RULES: readonly Rule[] = [
  {
    pattern: /\\([!-/:-@[-`{-~])/y,
    read: ([, character = ''], styles) => [
      marker('\\'),
      text(character, styles),
    ],
  },
  {
    pattern: /(`+)(.*?[^`])\1(?!`)/y,
    read: ([, ticks = '', code = ''], styles) => [
      marker(ticks),
      text(code, styles),
      marker(ticks),
    ],
  },
  {
    pattern: /<!--.*?-->|<\/?[A-Za-z][^<>]*>/y,
    read: ([tag]) => [marker(tag)],
  },
  {
    pattern: /\[((?:\\.|[^\\\]])*)\]\((<[^<>]*>|[^\s()]*)\)/y,
    read: ([, label = '', address = ''], styles) => [
      marker('['),
      ...inlinePieces(label, styles),
      marker(']('),
      { text: address, kind: 'address', styles: [] },
      marker(')'),
    ],
  },
  {
    pattern: /(\*\*|__)(?=\S)(.+?)(?<=\S)\1/y,
    read: ([, delimiter = '', inside = ''], styles) =>
      wrapped(delimiter, inside, [...styles, 'strong']),
  },
  {
    pattern: /~~(?=\S)(.+?)(?<=\S)~~/y,
    read: ([, inside = ''], styles) =>
      wrapped('~~', inside, [...styles, 'strike']),
  },
  {
    pattern: /\*(?=[^\s*])(.+?)(?<=[^\s*])\*/y,
    read: ([, inside = ''], styles) =>
      wrapped('*', inside, [...styles, 'emphasis']),
  },
  {
    pattern: /(?<![\p{L}\p{N}_])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}_])/uy,
    read: ([, inside = ''], styles) =>
      wrapped('_', inside, [...styles, 'emphasis']),
  },
];

export function markdownLines(markdown: string): MarkdownLine[] {
  const lines: MarkdownLine[] = [];
  let fence: OpenFence | null = null;
  for (const line of linesOf(markdown)) {
    const lead = fence ? leadInAFence(line, fence.prefix) : leadOf(line);
    const rest = line.slice(lead.length);
    if (fence === null) {
      fence = fenceOpenedBy(lead, rest);
      lines.push(fence ? allMarker(lead, rest) : proseLine(lead, rest));
    } else if (closes(rest, fence.marks)) {
      fence = null;
      lines.push(allMarker(lead, rest));
    } else {
      lines.push(lineOf(lead, [text(rest, [])]));
    }
  }
  return lines;
}

function linesOf(markdown: string) {
  return markdown === '' ? [] : markdown.replace(/\n$/, '').split('\n');
}

function leadOf(line: string) {
  return LEAD.exec(line)?.[0] ?? '';
}

function leadInAFence(line: string, prefix: string) {
  if (line.startsWith(prefix)) return prefix;
  return prefix.startsWith(line) ? line : '';
}

function fenceOpenedBy(lead: string, rest: string): OpenFence | null {
  const marks = FENCE.exec(rest)?.[1];
  if (marks === undefined) return null;
  const prefix = lead.replace(LIST_MARKER, (listMarker) =>
    ' '.repeat(listMarker.length),
  );
  return { marks, prefix };
}

function closes(rest: string, openMarks: string) {
  const marks = CLOSING_FENCE.exec(rest)?.[1];
  return (
    marks !== undefined &&
    marks.startsWith(openMarks.charAt(0)) &&
    marks.length >= openMarks.length
  );
}

function proseLine(lead: string, rest: string) {
  const hashes = HEADING.exec(rest)?.[0];
  if (hashes !== undefined) {
    return lineOf(lead, inlinePieces(rest.slice(hashes.length)), {
      markers: hashes,
      isHeading: true,
    });
  }
  if (THEMATIC_BREAK.test(rest) || TABLE_DIVIDER.test(rest)) {
    return allMarker(lead, rest);
  }
  if (rest.startsWith('|')) return lineOf(lead, tablePieces(rest));
  return lineOf(lead, inlinePieces(rest));
}

function allMarker(lead: string, rest: string) {
  return lineOf(lead, [], { markers: rest });
}

function lineOf(
  lead: string,
  pieces: Piece[],
  { markers = '', isHeading = false } = {},
): MarkdownLine {
  return {
    pieces: merged([marker(lead + markers), ...pieces]),
    hangs: lead.length,
    isHeading,
  };
}

function tablePieces(row: string) {
  const pieces: Piece[] = [];
  let cellFrom = 0;
  for (const { 0: found, index } of row.matchAll(ESCAPE_OR_PIPE)) {
    if (found !== '|') continue;
    pieces.push(...cellPieces(row.slice(cellFrom, index)), marker('|'));
    cellFrom = index + 1;
  }
  return [...pieces, ...cellPieces(row.slice(cellFrom))];
}

function cellPieces(cell: string) {
  const [, before = '', inside = '', after = ''] = EDGE_SPACES.exec(cell) ?? [];
  return [marker(before), ...inlinePieces(inside), marker(after)];
}

function inlinePieces(line: string, styles: readonly Style[] = []) {
  const pieces: Piece[] = [];
  let plainFrom = 0;
  let at = 0;
  while (at < line.length) {
    const found = RULE_OPENERS.has(line.charAt(at))
      ? ruleAt(line, at, styles)
      : null;
    if (found === null) {
      at += 1;
      continue;
    }
    pieces.push(text(line.slice(plainFrom, at), styles), ...found.pieces);
    at += found.length;
    plainFrom = at;
  }
  return [...pieces, text(line.slice(plainFrom), styles)];
}

function ruleAt(line: string, at: number, styles: readonly Style[]) {
  for (const { pattern, read } of RULES) {
    pattern.lastIndex = at;
    const match = pattern.exec(line);
    if (match) return { pieces: read(match, styles), length: match[0].length };
  }
  return null;
}

function wrapped(delimiter: string, inside: string, styles: readonly Style[]) {
  return [
    marker(delimiter),
    ...inlinePieces(inside, styles),
    marker(delimiter),
  ];
}

function marker(value: string): Piece {
  return { text: value, kind: 'marker', styles: [] };
}

function text(value: string, styles: readonly Style[]): Piece {
  return { text: value, kind: 'text', styles };
}

function merged(pieces: Piece[]) {
  const kept: Piece[] = [];
  for (const piece of pieces) {
    const last = kept.at(-1);
    if (piece.text === '') continue;
    if (last && isSameLook(last, piece)) {
      kept[kept.length - 1] = { ...last, text: last.text + piece.text };
    } else {
      kept.push(piece);
    }
  }
  return kept;
}

function isSameLook(a: Piece, b: Piece) {
  return a.kind === b.kind && a.styles.join() === b.styles.join();
}
