import 'server-only';

import type { Env } from '@/server/env';

export type DeploymentEnv = Pick<
  Env,
  | 'APP_URL'
  | 'TRUSTED_PROXIES'
  | 'VERCEL_ENV'
  | 'VERCEL_PROJECT_PRODUCTION_URL'
  | 'VERCEL_BRANCH_URL'
>;

export type Deployment = {
  origin: string;
  baseURL: string | { allowedHosts: string[] };
  rpID: string;
  trustedProxies: string[];
};

const KOTSU_HOSTS = [
  'localhost:*',
  'kotsu.devazx.com',
  'usekotsu.vercel.app',
  'kotsu-*-dpakyj1as-projects.vercel.app',
];

const LOCALHOST = 'localhost';
const LOCAL_ORIGIN = `http://${LOCALHOST}:5687`;

export function deployment(env: DeploymentEnv): Deployment {
  return { ...address(env), trustedProxies: env.TRUSTED_PROXIES };
}

function address(env: DeploymentEnv) {
  if (env.APP_URL) {
    return {
      origin: env.APP_URL,
      baseURL: env.APP_URL,
      rpID: new URL(env.APP_URL).hostname,
    };
  }
  const host = vercelHost(env);
  return {
    origin: host ? `https://${host}` : LOCAL_ORIGIN,
    baseURL: { allowedHosts: KOTSU_HOSTS },
    rpID: host ?? LOCALHOST,
  };
}

function vercelHost({
  VERCEL_ENV,
  VERCEL_PROJECT_PRODUCTION_URL,
  VERCEL_BRANCH_URL,
}: DeploymentEnv) {
  if (VERCEL_ENV === 'production') return VERCEL_PROJECT_PRODUCTION_URL;
  if (VERCEL_ENV === 'preview') return VERCEL_BRANCH_URL;
  return undefined;
}
