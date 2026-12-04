const BEARER = /^Bearer (\S+)$/i;

export function bearerToken(authorization: string | null) {
  return authorization?.match(BEARER)?.[1] ?? null;
}
