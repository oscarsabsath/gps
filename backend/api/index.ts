import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';

let appInstance: FastifyInstance | null = null;

async function getApp(): Promise<FastifyInstance> {
  if (!appInstance) {
    appInstance = buildApp({
      enableLiveRenfe: (process.env.ENABLE_LIVE_RENFE_GTFSRT ?? 'true') === 'true',
      napApiKey: process.env.NAP_API_KEY,
    });
    await appInstance.ready();
  }
  return appInstance;
}

function normalizeUrl(rawUrl?: string): string {
  if (!rawUrl || rawUrl === '/api' || rawUrl === '/api/' || rawUrl === '/api/index' || rawUrl === '/api/index/') {
    return '/';
  }
  if (rawUrl.startsWith('/api/index?')) {
    return `/${rawUrl.slice('/api/index'.length)}`;
  }
  if (rawUrl.startsWith('/api/index/')) {
    return rawUrl.slice('/api/index'.length);
  }
  return rawUrl;
}

async function readBody(req: IncomingMessage): Promise<string | Buffer | undefined> {
  const method = (req.method ?? 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return undefined;
  }

  const parsedBody = (req as IncomingMessage & { body?: unknown }).body;
  if (parsedBody !== undefined) {
    if (typeof parsedBody === 'string' || Buffer.isBuffer(parsedBody)) {
      return parsedBody;
    }
    return JSON.stringify(parsedBody);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const app = await getApp();
    const method = (req.method ?? 'GET').toUpperCase() as
      | 'GET'
      | 'POST'
      | 'PUT'
      | 'PATCH'
      | 'DELETE'
      | 'HEAD'
      | 'OPTIONS';
    const url = normalizeUrl(req.url);
    const payload = await readBody(req);

    const headers: Record<string, string | string[]> = {};
    for (const [key, value] of Object.entries(req.headers)) {
      if (value !== undefined && key.toLowerCase() !== 'content-length') {
        headers[key] = value;
      }
    }

    const response = await app.inject({
      method,
      url,
      headers,
      payload,
    });

    res.statusCode = response.statusCode;
    for (const [key, value] of Object.entries(response.headers)) {
      const lower = key.toLowerCase();
      if (value !== undefined && lower !== 'transfer-encoding' && lower !== 'content-length') {
        res.setHeader(key, value);
      }
    }

    res.end(response.rawPayload);
  } catch (error) {
    console.error('Vercel handler error:', error);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : String(error),
      })
    );
  }
}
