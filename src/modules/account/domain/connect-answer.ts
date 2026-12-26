import 'server-only';

import { auth } from '@/server/auth/auth';
import { answerConnectRequest } from '@/server/auth/connect-request';

import { ConnectAnswer } from '../core/connect-request';

export function answerAssistant(headers: Headers, answer: ConnectAnswer) {
  return answerConnectRequest({
    auth,
    headers,
    ...ConnectAnswer.parse(answer),
  });
}
