export const TEMPLATE_IDS = [
  'language',
  'course',
  'jobSearch',
  'blank',
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

type TemplateDoc = { title: string; markdown: string };

type TemplateShelf = { name: string; docs: readonly TemplateDoc[] };

export type Template = { shelves: readonly TemplateShelf[] };

export type Templates = Record<TemplateId, Template>;
