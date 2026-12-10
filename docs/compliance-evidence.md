# Compliance evidence

Medical device software is regulated. Standards such as IEC 62304 (software life cycle) and ISO 13485 (quality management), and the FDA's design controls, expect a manufacturer to show, for every release:

1. **The right thing was built:** every requirement is implemented, and the tests that verify it passed.
2. **The thing was built right:** the released software came from the reviewed source, through the controlled process, and wasn't changed afterwards.

Many teams assemble that evidence by hand in spreadsheets. The twin produces it automatically on every change: the **requirement traceability** table answers the first question, the **build attestation** the second.

> The twin is a simulation. It shows the mechanics; it doesn't make anything compliant on its own.

## Requirement traceability

![Traceability: a requirement in Azure Boards links by its ID to the quality rule, the tests and the evidence in the GitHub Actions run](diagrams/traceability.png)

### One ID everywhere

The requirement ID, for example `REQ-EOL-011`, is the thread that ties everything together:

| Where | How the ID appears |
|---|---|
| Azure Boards | The work item title: "REQ-EOL-011 Quarantine units that fail the end-of-line safety test" (AB#1801) |
| [`requirements.json`](../requirements.json) | Maps `REQ-EOL-011` to work item 1801 |
| [`src/quality/rules.ts`](../src/quality/rules.ts) | The rule's `id: 'REQ-EOL-011'` |
| Tests | `describe('REQ-EOL-011 Quarantine units that fail the end-of-line safety test', …)` |
| Device history record | A quarantined unit names `REQ-EOL-011` as the rule that held it |
| Pull request | `Fixes AB#1801` links the change to the work item and closes it on merge |

### How the table is made

1. Vitest runs the tests and writes a JUnit report, `reports/junit.xml`.
2. [`scripts/traceability.mjs`](../scripts/traceability.mjs) reads the report, finds every `REQ-XXX-NNN` in the test names and matches it with `requirements.json`.
3. It writes a Markdown table into the run summary and into `reports/traceability.md`.
4. The `test-evidence` artifact keeps both files with the run.

### Reading the table

| Result | Meaning |
|---|---|
| ✅ *n* passed | Tests verify the requirement and all passed |
| ❌ *n* of *m* failed | At least one test failed; the build fails too |
| ⚠️ No tests yet | No test names the requirement: it isn't verified |
| ⚠️ *n* passed, *m* skipped | A skipped test is missing evidence, so the requirement doesn't count as verified |
| 🔁 This CI run | A process requirement that the run itself demonstrates (REQ-OPS-001) |
| 🚀 Deploy workflow, not this run | Demonstrated by the Deploy workflow (REQ-OPS-002) |

A test that names an ID missing from `requirements.json` is listed below the table, so typos don't go unnoticed.

REQ-EOL-014 has boundary tests on both sides of ±5 % and a default-rules simulation test that verifies quarantine reasons and zero out-of-spec shipments with calibration drift on. The table still shows **⚠️ No tests yet** for REQ-ALM-020 and REQ-DHR-002: they're proposed in Azure Boards and not implemented yet.

### Why it matters

- **No manual work:** the evidence matches exactly the code that was tested, every time.
- **What it doesn't do:** it links tests to requirements by the ID in their names. Whether those tests really cover the acceptance criteria is still a matter for review.
- **Gaps are visible:** an unverified requirement shows up in every run.
- **Auditors can follow it both ways:** from a requirement to its tests and results, and from a test back to its requirement.

## Build attestation

![Build provenance: the Build job builds the image, pushes it, and signs an attestation with Sigstore; dev and prod deploy the same digest; anyone can verify it](diagrams/build-provenance.png)

### What it is

An attestation is a **signed certificate of origin** for the container image. After the Build job pushes the image, the step `Attest the build provenance` ([`actions/attest-build-provenance`](https://github.com/actions/attest-build-provenance)) records:

| Field | Example from run 48271977487 |
|---|---|
| **Subject:** the image and its digest | `pltacrvapx4jmyicipq.azurecr.io/pump-line-twin@sha256:d8de5912…` |
| **Source:** repository and commit | `codecurrent-sandbox/pump-line-twin` at `da3566a` |
| **Builder:** workflow and ref | `.github/workflows/deploy.yml@refs/heads/main` |
| **Run:** the run that built it | `actions/runs/48271977487/attempts/1` |

The statement uses the SLSA provenance format. GitHub signs it with a short-lived certificate from Sigstore, tied to the workflow's identity, and records the signature in the public Rekor transparency log. The attestations of the repository are listed under **Actions → Attestations** on GitHub.

### Why it matters

- **Tamper-evident:** the digest is a fingerprint of the image. Change one byte and the attestation no longer matches.
- **Known origin:** it proves the official workflow on `main` built the image from a specific commit, not someone's laptop.
- **Same bits everywhere:** dev and prod deploy the image by digest, not by a tag that could be moved, so prod runs what dev tested.

### Verify it yourself

Sign in to the registry, then verify the image:

```bash
az acr login --name pltacrvapx4jmyicipq
gh attestation verify \
  oci://pltacrvapx4jmyicipq.azurecr.io/pump-line-twin@sha256:d8de5912205e9967725f0ff6e1a9280d5034504f45cf8d5cdcc8bd8ed1b616a7 \
  --owner codecurrent-sandbox
```

It exits with 0 when the signature is valid and the image was built in a repository of `codecurrent-sandbox`. Add `--format json` to see the source commit, the workflow and the run. Take the digest of another release from the `Build and push the image` step of its Deploy run.

## Together

| Question an auditor asks | Evidence |
|---|---|
| Is every requirement implemented and tested? | Traceability table in the run summary and the `test-evidence` artifact |
| Was the change reviewed? | The pull request: Copilot code review, resolved threads, required checks |
| Who approved the release? | The prod deployment's approval in the Deploy run |
| Is prod running exactly that build? | The image digest, its attestation, and the smoke test that checks the commit |
| Which requirement caused a unit's quarantine? | The device history record names the rule ID |
