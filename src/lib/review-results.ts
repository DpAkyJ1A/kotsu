export const REVIEW_RESULTS = ['got_it', 'review', 'skip'] as const;

export type ReviewResult = (typeof REVIEW_RESULTS)[number];
