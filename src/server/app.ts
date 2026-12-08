import express, { type Express } from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isFaultId, type LineSimulation } from '../sim/line';
import type { HealthInfo, LineState } from '../sim/types';

export interface AppOptions {
  sim: LineSimulation;
  version: string;
  environment: string;
  startedAt: Date;
  /** Folder with the built dashboard. Omit to serve the API only. */
  webRoot?: string;
}

export function createApp({ sim, version, environment, startedAt, webRoot }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(express.json({ limit: '2kb' }));

  app.get('/api/health', (_req, res) => {
    const health: HealthInfo = { status: 'ok', version, environment, startedAt: startedAt.toISOString() };
    res.json(health);
  });

  app.get('/api/state', (_req, res) => {
    const state: LineState = { ...sim.snapshot(), build: { version, environment, instance: startedAt.toISOString() } };
    res.setHeader('Cache-Control', 'no-store');
    res.json(state);
  });

  app.get('/api/units/:serial', (req, res) => {
    const record = sim.getDeviceHistory(req.params.serial);
    if (!record) {
      res.status(404).json({ error: 'Unknown serial number' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(record);
  });

  app.post('/api/faults/:fault', (req, res) => {
    const { fault } = req.params;
    const active: unknown = req.body?.active;
    if (!isFaultId(fault)) {
      res.status(400).json({ error: 'Unknown fault' });
      return;
    }
    if (typeof active !== 'boolean') {
      res.status(400).json({ error: 'Body must be {"active": true|false}' });
      return;
    }
    sim.setFault(fault, active);
    res.json(sim.snapshot().faults);
  });

  app.post('/api/reset', (_req, res) => {
    sim.reset();
    res.status(204).end();
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (webRoot) {
    app.use(express.static(webRoot, { index: false, maxAge: '1h' }));
    // Read once at startup: the single-page app shell for every other GET.
    const indexHtml = readFileSync(join(webRoot, 'index.html'), 'utf8');
    app.use((req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.type('html').send(indexHtml);
    });
  }

  return app;
}
