import 'server-only';

import { APIError, createAuthMiddleware } from 'better-auth/api';

import type { SendSignInCode, SignInCode } from './send-sign-in-code';

const CODE_NOT_SENT = {
  code: 'CODE_NOT_SENT',
  message: 'The email with the code could not be sent',
};

export function codeDelivery(sendSignInCode: SendSignInCode) {
  const failedRequests = new WeakSet<Request>();

  async function deliver(code: SignInCode, request: Request | undefined) {
    try {
      await sendSignInCode(code);
    } catch (error) {
      if (request) failedRequests.add(request);
      throw error;
    }
  }

  const reportFailure = createAuthMiddleware((ctx) => {
    if (ctx.request && failedRequests.has(ctx.request)) {
      throw APIError.from('SERVICE_UNAVAILABLE', CODE_NOT_SENT);
    }
    return Promise.resolve();
  });

  return { deliver, reportFailure };
}
