import { mcpAccess } from '@/modules/account/mcp';
import { db } from '@/server/db/client';
import { createMcpRoute } from '@/server/mcp/create-mcp-route';

const mcpRoute = createMcpRoute({
  authenticate: (request) =>
    mcpAccess({ db, now: new Date() }, request.headers),
  tools: [],
});

export { mcpRoute as DELETE, mcpRoute as GET, mcpRoute as POST };
