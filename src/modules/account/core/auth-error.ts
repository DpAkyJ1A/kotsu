export type AuthError =
  | 'invalidEmail'
  | 'wrongCode'
  | 'expiredCode'
  | 'tooManyAttempts'
  | 'tooManyRequests'
  | 'tooManyCodes'
  | 'captchaFailed'
  | 'codeNotSent'
  | 'passkeyFailed'
  | 'passkeyExists'
  | 'sessionNotFresh'
  | 'googleFailed'
  | 'unknown';

type FailedRequest = { status: number; code?: string | undefined };

type AuthResult = { error: FailedRequest | null };

const TOO_MANY_REQUESTS = 429;

const ERROR_BY_CODE: Partial<Record<string, AuthError>> = {
  INVALID_EMAIL: 'invalidEmail',
  INVALID_OTP: 'wrongCode',
  OTP_EXPIRED: 'expiredCode',
  TOO_MANY_ATTEMPTS: 'tooManyAttempts',
  TOO_MANY_CODES: 'tooManyCodes',
  MISSING_RESPONSE: 'captchaFailed',
  VERIFICATION_FAILED: 'captchaFailed',
  CODE_NOT_SENT: 'codeNotSent',
  PASSKEY_NOT_FOUND: 'passkeyFailed',
  AUTHENTICATION_FAILED: 'passkeyFailed',
  CHALLENGE_NOT_FOUND: 'passkeyFailed',
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: 'passkeyExists',
  SESSION_NOT_FRESH: 'sessionNotFresh',
};

export async function authErrorOf(
  request: Promise<AuthResult>,
): Promise<AuthError | null> {
  try {
    const { error } = await request;
    return error && toAuthError(error);
  } catch {
    return 'unknown';
  }
}

function toAuthError({ status, code = '' }: FailedRequest): AuthError {
  const named = ERROR_BY_CODE[code];
  if (named) return named;
  return status === TOO_MANY_REQUESTS ? 'tooManyRequests' : 'unknown';
}
