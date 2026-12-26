import { mcpUrl } from '@/server/auth/auth';
import { protectedResourceMetadata } from '@/server/mcp/protected-resource';

export function GET() {
  return Response.json(protectedResourceMetadata(mcpUrl));
}
