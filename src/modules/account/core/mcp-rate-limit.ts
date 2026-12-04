export const MCP_REQUESTS_PER_MINUTE = 60;

const MINUTE_MS = 60_000;

export function rateWindowStart(now: Date) {
  return new Date(Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS);
}

export function secondsUntilNextWindow(now: Date) {
  const nextWindow = rateWindowStart(now).getTime() + MINUTE_MS;
  return Math.ceil((nextWindow - now.getTime()) / 1000);
}
