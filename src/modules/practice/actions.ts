'use server';

import { defineAction } from '@/server/actions';

import { startSession } from './domain/start-session';

export const startSessionAction = defineAction(startSession);
