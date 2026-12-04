export const FEATURE_STATUSES = ['ready', 'building', 'next'] as const;

export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export const FEATURES = [
  { id: 'docs', status: 'ready' },
  { id: 'practice', status: 'ready' },
  { id: 'search', status: 'ready' },
  { id: 'assistant', status: 'building' },
  { id: 'calendar', status: 'next' },
  { id: 'clock', status: 'next' },
  { id: 'sheets', status: 'next' },
] as const satisfies readonly { id: string; status: FeatureStatus }[];

export type Feature = (typeof FEATURES)[number];
export type FeatureId = Feature['id'];
