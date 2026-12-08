import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LineSimulation } from '../sim/line';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 8080);
const version = process.env.APP_VERSION ?? 'local';
const environment = process.env.APP_ENVIRONMENT ?? 'local';

// Start with a full line: simulate the last 45 seconds before going live.
const warmUpMs = 45_000;
// Serial numbers follow wall-clock time at the line rate, so a restarted twin continues the series instead of starting over.
const serialStart = 10_000 + (Math.floor(Date.now() / 3_400) % 80_000);
const sim = new LineSimulation({ seed: Date.now() % 2_147_483_647, serialStart, startTime: Date.now() - warmUpMs });
sim.step(warmUpMs);
sim.start();

// The bundled server lives in dist/server, the dashboard in dist/web.
const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../web');
const app = createApp({
  sim,
  version,
  environment,
  startedAt: new Date(),
  webRoot: existsSync(webRoot) ? webRoot : undefined,
});

const server = app.listen(port, () => {
  console.log(`Pump line twin listening on :${port} (${environment}, ${version})`);
});

const shutdown = () => {
  sim.stop();
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
