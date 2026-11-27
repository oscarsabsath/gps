import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './createApp';
import defaultServerApp from './server';

describe('España Transporte API', () => {
  const app = buildApp({ enableLiveRenfe: false });

  it('GET /api/health devuelve estado y conectores', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.ok, true);
    assert.ok(Array.isArray(body.connectors));
    assert.ok(body.connectors.length >= 3);
  });

  it('GET /api/regions cubre múltiples comunidades autónomas de España', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/regions' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.ok(body.regions.length >= 8);
  });

  it('GET /api/stations/:id/departures devuelve vías de salida para Renfe (Atocha)', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/stations/adif-60000/departures?mode=renfe',
    });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.station.id, 'adif-60000');
    assert.ok(body.departures.length > 0);
    for (const dep of body.departures) {
      assert.equal(dep.category, 'renfe');
      assert.equal(dep.platform.kind, 'via');
      assert.ok(dep.platform.label.startsWith('Vía '));
    }
  });

  it('GET /api/stations/:id/departures devuelve dársenas para buses intermunicipales (Moncloa)', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/stations/crtm-moncloa/departures?mode=bus_intermunicipal',
    });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.station.id, 'crtm-moncloa');
    assert.ok(body.departures.length > 0);
    for (const dep of body.departures) {
      assert.equal(dep.category, 'bus_intermunicipal');
      assert.equal(dep.platform.kind, 'darsena');
      assert.ok(dep.platform.label.startsWith('Dársena '));
      assert.ok(dep.platform.zone);
    }
  });

  it('GET /api/incidents permite filtrar por región y modo', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/incidents?region=cataluna&mode=renfe',
    });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.ok(body.incidents.length >= 1);
    assert.ok(body.incidents.every((i: { category: string }) => i.category === 'renfe'));
  });

  it('GET /api/map/overview devuelve estaciones, corredores e incidencias para MapLibre', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/map/overview?region=todas',
    });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.ok(body.stations.length >= 15);
    assert.ok(body.corridors.length >= 5);
    assert.ok(body.center.lat && body.center.lng);
  });

  it('export default en src/server.ts responde como entrypoint nativo de Fastify en Vercel', async () => {
    const res = await defaultServerApp.inject({ method: 'GET', url: '/' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, 'ok');
    assert.ok(Array.isArray(body.endpoints));
  });
});
