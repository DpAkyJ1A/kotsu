import { expect, vi } from 'vitest';

import type { SendSignInCode } from '@/server/auth/send-sign-in-code';
import { createTestAuth, requestCode } from '@/server/auth/testing';
import { dbTest as test } from '@/server/db/testing';

const quotaIsSpent = () =>
  Promise.reject(new Error('Resend refused the email: daily quota exceeded'));

test('a code the email service refuses is answered as not sent', async ({
  db,
}) => {
  const { auth } = createTestAuth(db, {}, { sendSignInCode: quotaIsSpent });

  const response = await requestCode(auth);

  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: 'CODE_NOT_SENT' });
});

test('the next request, once emails go out again, is answered as sent', async ({
  db,
}) => {
  const { auth } = createTestAuth(
    db,
    {},
    {
      sendSignInCode: vi
        .fn<SendSignInCode>()
        .mockImplementationOnce(quotaIsSpent)
        .mockResolvedValue(),
    },
  );
  await requestCode(auth);

  const response = await requestCode(auth);

  expect(response.status).toBe(200);
});
