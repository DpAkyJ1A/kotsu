import 'server-only';

import { answer } from '@/server/actions';

import { search } from './domain/queries';

export async function searchRoute(request: Request) {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  return Response.json(await answer(search, { q }));
}
