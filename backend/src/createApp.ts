import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { z } from 'zod';
import type { HealthResponse, IncidentSeverity, RegionId, TransportCategory } from '@transporte-es/shared';
import { TransportService } from './services/transportService';

const RegionEnum = z.enum([
  'todas',
  'madrid',
  'cataluna',
  'andalucia',
  'valencia',
  'pais_vasco',
  'aragon',
  'galicia',
  'castilla_leon',
  'asturias',
]);

const ModeEnum = z.enum(['renfe', 'bus_intermunicipal']);
const SeverityEnum = z.enum(['critical', 'moderate', 'info']);

export interface AppConfig {
  enableLiveRenfe?: boolean;
  napApiKey?: string;
}

export function registerRoutes(app: FastifyInstance, config?: AppConfig): FastifyInstance {
  const service = new TransportService({
    enableLiveRenfe: config?.enableLiveRenfe ?? false,
    napApiKey: config?.napApiKey,
  });

  app.register(cors, {
    origin: true,
  });

  app.get('/', async () => ({
    service: 'espana-transporte-api',
    status: 'ok',
    endpoints: [
      '/api/health',
      '/api/regions',
      '/api/stations',
      '/api/stations/:id/departures',
      '/api/incidents',
      '/api/map/overview',
    ],
  }));

  app.get('/api/health', async (): Promise<HealthResponse> => {
    return {
      ok: true,
      service: 'espana-transporte-api',
      timestamp: new Date().toISOString(),
      connectors: service.getConnectorsStatus(),
    };
  });

  app.get('/api/regions', async () => {
    const regions = await service.getRegions();
    return { regions };
  });

  app.get('/api/stations', async (request, reply) => {
    const schema = z.object({
      region: RegionEnum.optional(),
      mode: ModeEnum.optional(),
      q: z.string().max(80).optional(),
    });

    const parsed = schema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Parámetros de consulta inválidos', details: parsed.error.flatten() });
    }

    const stations = await service.getStations({
      region: parsed.data.region as RegionId | undefined,
      mode: parsed.data.mode as TransportCategory | undefined,
      q: parsed.data.q,
    });

    return { stations, total: stations.length };
  });

  app.get('/api/stations/:id/departures', async (request, reply) => {
    const paramsSchema = z.object({ id: z.string().min(1) });
    const querySchema = z.object({ mode: ModeEnum.optional() });

    const params = paramsSchema.safeParse(request.params);
    const query = querySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.status(400).send({ error: 'Solicitud inválida' });
    }

    const board = await service.getStationDepartures(
      params.data.id,
      query.data.mode as TransportCategory | undefined
    );

    if (!board) {
      return reply.status(404).send({ error: `Estación '${params.data.id}' no encontrada` });
    }

    return board;
  });

  app.get('/api/incidents', async (request, reply) => {
    const schema = z.object({
      region: RegionEnum.optional(),
      mode: ModeEnum.optional(),
      severity: SeverityEnum.optional(),
    });

    const parsed = schema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Parámetros de incidencias inválidos' });
    }

    const incidents = await service.getIncidents({
      region: parsed.data.region as RegionId | undefined,
      mode: parsed.data.mode as TransportCategory | undefined,
      severity: parsed.data.severity as IncidentSeverity | undefined,
    });

    return {
      incidents,
      total: incidents.length,
      updatedAt: new Date().toISOString(),
    };
  });

  app.post('/api/incidents/refresh', async () => {
    const incidents = await service.getIncidents({ forceRefresh: true });
    return {
      refreshed: true,
      total: incidents.length,
      updatedAt: new Date().toISOString(),
    };
  });

  app.get('/api/map/overview', async (request, reply) => {
    const schema = z.object({
      region: RegionEnum.optional(),
      mode: ModeEnum.optional(),
    });

    const parsed = schema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Parámetros de mapa inválidos' });
    }

    const overview = await service.getMapOverview(
      (parsed.data.region as RegionId | undefined) ?? 'todas',
      parsed.data.mode as TransportCategory | undefined
    );
    return overview;
  });

  return app;
}

export function buildApp(config?: AppConfig): FastifyInstance {
  const app = Fastify({ logger: false });
  return registerRoutes(app, config);
}
