import 'server-only';

import { fetchClientMetadataResource } from '@better-auth/cimd/node';

import { mcpServerUrl } from '@/lib/mcp-server-url';
import { db } from '@/server/db/client';
import { env } from '@/server/env';

import { createAuth } from './create-auth';
import { deployment } from './deployment';
import { googleClient } from './google-client';
import { sendSignInCode } from './send-sign-in-code';

const google = googleClient(env);
const kotsu = deployment(env);

export const mcpUrl = mcpServerUrl(kotsu.origin);

export const auth = createAuth({
  db,
  secret: env.BETTER_AUTH_SECRET,
  sendSignInCode,
  deployment: kotsu,
  google,
  mcpUrl,
  fetchClientMetadata: fetchClientMetadataResource,
});

export const hasGoogleSignIn = google !== undefined;
