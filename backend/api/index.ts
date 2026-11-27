import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from '../src/app';

const app = buildApp({
  enableLiveRenfe: (process.env.ENABLE_LIVE_RENFE_GTFSRT ?? 'true') === 'true',
  napApiKey: process.env.NAP_API_KEY,
});

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await app.ready();
  app.server.emit('request', req, res);
}
