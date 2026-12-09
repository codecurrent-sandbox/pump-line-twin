# The delivery pipeline

Every change follows the same path: a requirement in Azure Boards, a pull request in GitHub, checks, a merge, and an automated deployment to Azure, first to dev, then to prod after an approval.

![The delivery pipeline: pull request checks, then the Deploy run with Test, Build and publish, Dev and Prod after approval](diagrams/delivery-pipeline.png)

## Before the merge: the pull request

A pull request references its requirement with `Fixes AB#<id>`, so Azure Boards links it to the work item and closes the work item when the pull request merges. Resolve the requirement before the merge: a requirement that is still Proposed is closed with the reason *Rejected*.

The ruleset **main · validated software** protects `main`. A pull request can only merge when:

- the **Build and test** check passes ([`ci.yml`](../.github/workflows/ci.yml): type check, unit tests, requirement traceability, build, container build),
- all review threads are resolved.

**Copilot code review** reviews every pull request automatically, and again on every push, so its comments become threads that must be resolved.

CodeQL code scanning also analyzes every pull request for security problems.

## After the merge: the Deploy run

[`deploy.yml`](../.github/workflows/deploy.yml) starts on every push to `main`, except when the push only changes Markdown files or `docs/`. A run page, such as [run 48271977487](https://github.com/codecurrent-sandbox/pump-line-twin/actions/runs/48271977487), has these parts.

### Header

| Field | Meaning |
|---|---|
| Title | The commit message, for example "Merge pull request #4 from …" |
| Triggered via push | The merge to `main` started the run |
| Status | ✓ Success when every job passed |
| Total duration | Wall-clock time, including any wait for the prod approval |
| Artifacts | Files the run kept: `test-evidence` |

### The four jobs

Each job starts only when the one before it succeeded.

| Job | Steps | Why |
|---|---|---|
| **Test / Build and test** | The same CI as on the pull request, now on the merged commit: type check, unit tests, traceability table, app build and a trial container build | Nothing ships unless the merged source passes its tests. |
| **Build and publish the image** | Sign in to Azure with OIDC; deploy the shared infrastructure from [`infra/main.bicep`](../infra/main.bicep); build the release image and push it to Azure Container Registry; attest the build provenance | The release image is built once, here, and identified by its digest. The [attestation](compliance-evidence.md#build-attestation) records how it was built. |
| **Dev / Deploy to dev** | Sign in with OIDC; deploy the container app from [`infra/app.bicep`](../infra/app.bicep) with the image digest; smoke test | The smoke test calls `/api/health` until the published image reports this commit, so "deployed" means really running. |
| **Prod / Deploy to prod** | The same steps as dev, with the same image | Prod gets exactly the image dev tested, identified by its digest, never a rebuild. |

The names "Test /", "Dev /" and "Prod /" come from reusable workflows: Deploy calls [`ci.yml`](../.github/workflows/ci.yml) and, twice, [`deploy-app.yml`](../.github/workflows/deploy-app.yml).

### The prod approval

The `prod` environment has a required reviewer. The Prod job waits with **Waiting for review** until the reviewer clicks **Review deployments → Approve and deploy**. This is the release sign-off. The `dev` environment has no approval, so dev always runs the latest `main`.

### Summary

Below the job graph, the run summary shows:

- the **requirement traceability** table from the Test job: each requirement, its work item and its test results (see [Compliance evidence](compliance-evidence.md#requirement-traceability)),
- one line per environment: **dev runs `da3566a`: https://plt-dev…** and **prod runs `da3566a`: https://plt-prod…**, written by the smoke tests.

### Artifacts

`test-evidence` is a zip with the JUnit test report and the traceability table, kept with the run as the release's test evidence.

## Sign-in without secrets

GitHub Actions signs in to Azure with **OIDC**: for each job, GitHub issues a short-lived token. Azure trusts it only for jobs on `main` or in the `dev` and `prod` environments of this repository, and exchanges it for an Azure token of a user-assigned managed identity. The repository stores only the client, tenant and subscription IDs as variables; there are no passwords or keys to leak or rotate. [`infra/bootstrap.sh`](../infra/bootstrap.sh) creates the identities and their federated credentials once.

## Where it runs

Everything runs in one resource group in Azure:

| Resource | Purpose |
|---|---|
| Azure Container Registry | Stores the container images |
| Container Apps environment | Hosts the apps, with logs in Log Analytics |
| `plt-dev`, `plt-prod` | The twin in dev and prod |
| Managed identities | One for GitHub Actions (OIDC), one for the apps to pull images (AcrPull) |
