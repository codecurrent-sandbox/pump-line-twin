import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LineSimulation } from '../sim/line';
import { createApp } from './app';

const port = Number(process.env.PORT ?? 8080);
const version = process.env.APP_VERSION ?? 'local';
const environment = process.env.APP_ENVIRONMENT ?? 'local';

const sim = new LineSimulation({ seed: Date.now() % 2_147_483_647, serialStart: 4201 });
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
