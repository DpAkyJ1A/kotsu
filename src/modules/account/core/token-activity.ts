const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

export type TokenActivity = 'recent' | 'idle' | 'never';

export function tokenActivity(
  lastUsedAt: Date | null,
  now: Date,
): TokenActivity {
  if (!lastUsedAt) return 'never';
  return now.getTime() - lastUsedAt.getTime() < RECENT_MS ? 'recent' : 'idle';
}
