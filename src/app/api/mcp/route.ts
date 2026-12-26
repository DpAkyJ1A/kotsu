import { mcpAccess } from '@/modules/account/mcp';
import { listCardsTool } from '@/modules/cards/mcp';
import {
  appendToDocTool,
  createCardsTool,
  createDocTool,
  readDocTool,
} from '@/modules/docs/mcp';
import { createPracticePresetTool } from '@/modules/practice/mcp';
import { searchTool } from '@/modules/search/mcp';
import { createShelfTool, listShelvesTool } from '@/modules/shelves/mcp';
import { mcpUrl } from '@/server/auth/auth';
import { db } from '@/server/db/client';
import { createMcpRoute } from '@/server/mcp/create-mcp-route';

const mcpRoute = createMcpRoute({
  mcpUrl,
  authenticate: (request) =>
    mcpAccess({ db, now: new Date(), mcpUrl }, request.headers),
  tools: [
    searchTool,
    listShelvesTool,
    readDocTool,
    listCardsTool,
    createShelfTool,
    createDocTool,
    appendToDocTool,
    createCardsTool,
    createPracticePresetTool,
  ],
});

export { mcpRoute as DELETE, mcpRoute as GET, mcpRoute as POST };
