# Copilot instructions

This repository is a digital twin of the PX-200 infusion pump final assembly and test line. It is a simulation for demonstration, not a medical device, and the product and all values are fictitious. Requirements live in Azure Boards (project "Pump Line Twin"); every change traces to one.

## Architecture

- `src/sim/` is the simulation: stations, units, KPIs. `line.ts` is the single source of truth; the dashboard only reads `/api/state`.
- `src/quality/rules.ts` holds the quality rules. One rule per requirement; the rule `id` is the requirement ID, for example `REQ-EOL-011`. Rules are pure: they read a station record and return a quarantine reason or `null`. The line applies every rule in `qualityRules` at the station named by its `stationId`, and the dashboard shows each rule as a gate sign with a chute into the quarantine cage.
- `src/sim/product.ts` holds the product specification, such as the flow accuracy limit and the released firmware.
- `src/server/` is the Express API: `/api/health`, `/api/state`, `/api/units/:serial`, `/api/faults/:fault`, `/api/reset`.
- `src/web/` is the React dashboard (Vite), an isometric view of the line.
- `test/` holds the Vitest tests. `requirements.json` maps requirement IDs to Azure Boards work items for the CI traceability summary.
- `infra/` holds the Bicep for Azure Container Apps; `.github/workflows/` holds CI and the deployment.

## Conventions

- Implement a new quality rule in `src/quality/rules.ts` and add it to `qualityRules`. Take limits from `src/sim/product.ts`; don't hard-code them twice.
- A quarantine reason names the measured value and the limit, for example `Flow deviation +6.20 % outside ±5 %`.
- Name the `describe` block of every test after the requirement it verifies: `REQ-XXX-NNN <requirement title>`. Cover the limit itself and both sides of it.
- Keep the simulation deterministic: use the injected `rng`, never `Math.random()`.
- Keep tests independent of the set of rules: a test that needs units to pass a gate builds its own `LineSimulation` with explicit `rules`.
- When a requirement describes line behavior, also add a `LineSimulation` test with the default rules that shows it, for example quarantined units with the rule ID in their device history record.
- Don't add dependencies unless the requirement needs them.
- Before you finish, run `npm run typecheck`, `npm test` and `npm run build`.

## Pull requests

- Reference the Azure Boards work item in the description with `Fixes AB#<id>`, so the work item closes when the pull request merges.
- Summarize what changed and which tests verify the requirement.
