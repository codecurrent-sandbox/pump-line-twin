<p align="center"><img src="docs/brand/banner.png" alt="Pump Line Twin: units on a conveyor pass three gates, Build and test, Copilot review and Prod approval" width="100%"></p>

# PX-200 line twin

A digital twin of the final assembly and end-of-line test line for the PX-200 infusion pump. It mirrors every station and unit in real time, applies quality rules that carry their requirement IDs, and keeps a device history record per serial number.

> **Simulation for demonstration only.** PX-200 is a fictitious product, every value is synthetic, and nothing here is a medical device or connected to real equipment.

## How the pieces fit

![A requirement in Azure Boards starts GitHub Copilot; the pull request passes CI, CodeQL and Copilot review; the Deploy workflow tests the merged commit and ships one image to Azure Container Apps, first dev, then prod after approval.](docs/diagrams/architecture.png)

The diagram is drawn in Excalidraw: open [`docs/diagrams/architecture.excalidraw`](docs/diagrams/architecture.excalidraw) to change it, then export it to `docs/diagrams/architecture.png`. The [docs](docs/README.md) explain the production line, the delivery pipeline and the compliance evidence, and hold the [demo scripts](docs/demo/README.md). The banner and the icon, also the Azure DevOps project image, are in [`docs/brand`](docs/brand).

- **Line simulation** (`src/sim`): six stations, queues, blocking, faults, KPIs and device history records. The server owns the state; the dashboard polls `/api/state`.
- **Quality rules** (`src/quality/rules.ts`): one rule per requirement, named by its ID. A failed rule quarantines the unit and writes the reason into the record.
- **Dashboard** (`src/web`): an isometric view of the line. Every quality rule shows up as a gate sign with a chute into the quarantine cage.
- **Evidence** (`scripts/traceability.mjs`): CI maps the tests to the requirements in `requirements.json` and writes a traceability table into the run summary.

## Run it locally

```bash
npm ci
npm run dev        # API on :8080, dashboard on http://localhost:5173
npm test           # unit tests
npm run build && npm start
```

## Delivery

- `.github/workflows/ci.yml` runs on every pull request: type check, tests, traceability summary, build, container build.
- `.github/workflows/deploy.yml` runs on every merge to `main` that changes more than Markdown or `docs/`: first the same CI on the merged commit, then shared infrastructure from `infra/main.bicep`, one image, build provenance attestation, then `dev` and `prod` through the reusable `deploy-app.yml`. `prod` waits for an approval.
- GitHub Actions signs in to Azure with OIDC and a user-assigned managed identity; the repository has no Azure secrets. `infra/bootstrap.sh` creates the identities once.

## Presenter controls

The footer switches faults on and off: calibration drift, firmware station down and a wrong firmware image. **Reset line** clears units and counters.
