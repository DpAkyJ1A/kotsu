import { toNextJsHandler } from 'better-auth/next-js';

import { auth } from '@/server/auth/auth';

export const { GET } = toNextJsHandler(auth);
