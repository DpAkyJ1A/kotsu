import type { TemplateId, Templates } from './template';

export type TemplatePreview = {
  shelves: readonly string[];
  docs: number;
  cards: number;
};

export type TemplatePreviews = Record<TemplateId, TemplatePreview>;

export function previewsOf(
  templates: Templates,
  cardCountOf: (markdown: string) => number,
): TemplatePreviews {
  const previewOf = (id: TemplateId) => {
    const { shelves } = templates[id];
    const docs = shelves.flatMap((shelf) => shelf.docs);
    return {
      shelves: shelves.map((shelf) => shelf.name),
      docs: docs.length,
      cards: docs.reduce((sum, doc) => sum + cardCountOf(doc.markdown), 0),
    };
  };
  return {
    language: previewOf('language'),
    course: previewOf('course'),
    jobSearch: previewOf('jobSearch'),
    blank: previewOf('blank'),
  };
}
