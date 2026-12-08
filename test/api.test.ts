import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/server/app';
import { LineSimulation } from '../src/sim/line';
import { LAYOUT, cageSpot } from '../src/web/iso';

function setup() {
  const sim = new LineSimulation({ seed: 21, startTime: Date.UTC(2026, 11, 10, 13, 0, 0) });
  const app = createApp({ sim, version: 'abc1234', environment: 'dev', startedAt: new Date('2026-12-10T13:00:00Z') });
  return { sim, app };
}

describe('REQ-EOL-014 Quarantine units outside ±5 % flow accuracy', () => {
  it('exposes the calibration quality gate to the dashboard', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/state').expect(200);
    expect(res.body.rules).toContainEqual({
      id: 'REQ-EOL-014',
      title: 'Quarantine units outside ±5 % flow accuracy',
      stationId: 'calibration',
    });
  });
});

describe('REQ-UI-003 Show the running version and environment', () => {
  it('returns the build with every line state, so the dashboard never mixes builds', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/state').expect(200);
    expect(res.body.build).toEqual({ version: 'abc1234', environment: 'dev', instance: '2026-12-10T13:00:00.000Z' });
  });

  it('returns status, version and environment from /api/health', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body).toEqual({
      status: 'ok',
      version: 'abc1234',
      environment: 'dev',
      startedAt: '2026-12-10T13:00:00.000Z',
    });
  });
});

describe('REQ-UI-001 Animated line view with station status', () => {
  it('exposes the stations, units and quality rules the line view draws', async () => {
    const { sim, app } = setup();
    sim.step(30_000);
    const res = await request(app).get('/api/state').expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.stations).toHaveLength(6);
    expect(res.body.units.length).toBeGreaterThan(0);
    expect(res.body.rules.map((r: { id: string }) => r.id)).toEqual(
      expect.arrayContaining(['REQ-FW-005', 'REQ-EOL-011']),
    );
  });

  it('places every quarantined unit inside the cage', () => {
    const { x0, x1, y0, y1 } = LAYOUT.cage;
    // PX200-2702-00001 hashes above 2^31, which a signed shift turned into a spot outside the cage.
    for (const serial of ['PX200-2702-00001', ...Array.from({ length: 2_000 }, (_, i) => `PX200-2612-${10_000 + i}`)]) {
      const [x, y] = cageSpot(serial);
      expect(x > x0 && x < x1 && y > y0 && y < y1, serial).toBe(true);
    }
  });
});

describe('REQ-DHR-001 Device history record per serial number', () => {
  it('returns the record of a known unit', async () => {
    const { sim, app } = setup();
    sim.step(120_000);
    const serial = sim.snapshot().recent[0].serial;
    const res = await request(app).get(`/api/units/${serial}`).expect(200);
    expect(res.body.serial).toBe(serial);
    expect(res.body.records.length).toBeGreaterThan(0);
  });

  it('returns 404 for an unknown serial number', async () => {
    const { app } = setup();
    await request(app).get('/api/units/PX200-0000-00000').expect(404);
  });
});

describe('REQ-SIM-002 Switch line faults on and off for demonstrations', () => {
  it('switches a fault on and off', async () => {
    const { app } = setup();
    const on = await request(app).post('/api/faults/calibration-drift').send({ active: true }).expect(200);
    expect(on.body['calibration-drift']).toBe(true);
    const off = await request(app).post('/api/faults/calibration-drift').send({ active: false }).expect(200);
    expect(off.body['calibration-drift']).toBe(false);
  });

  it('rejects unknown faults and invalid bodies', async () => {
    const { app } = setup();
    await request(app).post('/api/faults/meteor-strike').send({ active: true }).expect(400);
    await request(app).post('/api/faults/calibration-drift').send({ active: 'yes' }).expect(400);
  });

  it('resets the line', async () => {
    const { sim, app } = setup();
    sim.step(60_000);
    await request(app).post('/api/reset').expect(204);
    expect(sim.snapshot().units).toHaveLength(0);
  });
});
