import { mcpAccess } from '@/modules/account/mcp';
import { listCardsTool } from '@/modules/cards/mcp';
import { readDocTool } from '@/modules/docs/mcp';
import { searchTool } from '@/modules/search/mcp';
import { listShelvesTool } from '@/modules/shelves/mcp';
import { db } from '@/server/db/client';
import { createMcpRoute } from '@/server/mcp/create-mcp-route';

const mcpRoute = createMcpRoute({
  authenticate: (request) =>
    mcpAccess({ db, now: new Date() }, request.headers),
  tools: [searchTool, listShelvesTool, readDocTool, listCardsTool],
});

export { mcpRoute as DELETE, mcpRoute as GET, mcpRoute as POST };
