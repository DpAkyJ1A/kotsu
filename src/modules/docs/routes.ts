import 'server-only';

import { answer } from '@/server/actions';

import { SaveDocInput } from './core/doc';
import { LARGEST_KEEPALIVE_BYTES } from './core/save-limits';
import { saveDoc } from './domain/commands';
import { getDocAnchor, getDocAnchors } from './domain/queries';

const NOT_A_SAVE = { ok: false, error: { code: 'VALIDATION' } } as const;
const TOO_LONG = { ok: false, error: { code: 'LIMIT' } } as const;

type DocRoute = { params: Promise<{ itemId: string }> };

type DocAnchorRoute = { params: Promise<{ itemId: string; blockId: string }> };

export async function saveDocRoute(request: Request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin') {
    return Response.json(NOT_A_SAVE, { status: 403 });
  }
  if (!fitsAKeepalive(request)) {
    return Response.json(TOO_LONG, { status: 413 });
  }
  const save = SaveDocInput.safeParse(await request.json().catch(() => null));
  if (!save.success) return Response.json(NOT_A_SAVE);
  return Response.json(await answer(saveDoc, save.data));
}

export async function docAnchorsRoute(_request: Request, { params }: DocRoute) {
  const { itemId } = await params;
  return Response.json(await answer(getDocAnchors, { id: itemId }));
}

export async function docAnchorRoute(
  _request: Request,
  { params }: DocAnchorRoute,
) {
  const { itemId, blockId } = await params;
  return Response.json(await answer(getDocAnchor, { id: itemId, blockId }));
}

function fitsAKeepalive(request: Request) {
  const length = Number(request.headers.get('content-length') ?? Number.NaN);
  return length <= LARGEST_KEEPALIVE_BYTES;
}
