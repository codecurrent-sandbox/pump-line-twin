# Demo: from requirement to production, with evidence

**Story:** the line ships infusion pumps that deliver the wrong dose. A requirement in Azure Boards says it must stop. GitHub Copilot implements it, CI proves it against the requirement, and the fix reaches production through dev and an approval. Every step leaves evidence that supports an audit.

| | |
|---|---|
| **Length** | 15–20 minutes |
| **Audience** | Manufacturing, medtech and other regulated industries; engineering leads |
| **Shows** | Azure Boards, Copilot cloud agent, pull request checks with requirement traceability, Copilot code review, GitHub Actions, environments with approval, build attestation, Azure Container Apps |
| **Requirement** | REQ-EOL-014 Quarantine units outside ±5 % flow accuracy ([AB#1803](https://dev.azure.com/edcenano/Pump%20Line%20Twin/_workitems/edit/1803)) |

Background for the presenter: [The production line](../production-line.md), [The delivery pipeline](../delivery-pipeline.md), [Compliance evidence](../compliance-evidence.md).

## Before the demo

### The day before

- [ ] REQ-EOL-014 isn't implemented on `main`: `src/quality/rules.ts` has no `REQ-EOL-014`, and AB#1803 is **Proposed**. If an earlier demo implemented it, [reset](#after-the-demo) first.
- [ ] You're a required reviewer of the `prod` environment (**Settings → Environments → prod**).
- [ ] **Backup pull request:** on AB#1803, start Copilot once, as in step 2.3, and leave its pull request open. Copilot needs 10–20 minutes. If the live run is slow, you switch to this one.
- [ ] Both apps answer: [dev](https://plt-dev.salmondesert-72812ed3.norwayeast.azurecontainerapps.io) and [prod](https://plt-prod.salmondesert-72812ed3.norwayeast.azurecontainerapps.io).

### 15 minutes before

- [ ] In dev and prod: all faults off, then **Reset line**.
- [ ] Open these tabs, in this order:
  1. Prod dashboard
  2. The [**Requirements** dashboard](https://dev.azure.com/edcenano/Pump%20Line%20Twin/_dashboards/dashboard/09622e44-c4bd-4e4b-bf53-bdc47f901d9e) in Azure Boards
  3. AB#1803
  4. The repository's **Actions** tab, with the latest Deploy run
  5. The backup pull request
  6. Dev dashboard. Open it before the merge: the dashboard remembers the gates of the build it saw, so it can highlight the new one later.

## The demo

Each step says what to **do** and what to **say**.

### 1. The line and the problem (3 min)

**1.1** Show the prod dashboard.
> "This is a digital twin of the final assembly and test line for an infusion pump, the device that delivers medicine into a patient. Six stations: board test, firmware, assembly, flow calibration, safety test, packing. Each box on the belt is one pump with its own serial number."

**1.2** Point at the two gate signs and the red cage.
> "After firmware and after the safety test there's a quality gate. A pump that fails it drops into quarantine and never ships. Each gate is a requirement from Azure Boards, implemented as code."

**1.3** Click a shipped unit to open its device history record.
> "Every pump has a device history record: every station, every measurement. Medical device makers must keep this for every unit."

**1.4** Switch on **Calibration drift**. Wait 30 seconds and point at **Out-of-spec shipped**.
> "Now the calibration station drifts. Many pumps now deliver more than 5 % too much, and they still ship, because flow calibration has no gate. This counter is the one a quality manager never wants to see above zero."

### 2. The requirement (2 min)

**2.1** Show the **Requirements** dashboard in Azure Boards.
> "Here are our requirements. Most are closed. Three are still proposed, including the flow accuracy requirement."

**2.2** Open AB#1803 and read the acceptance criteria.
> "Clear criteria: quarantine outside ±5 %, exactly 5 % passes, the record names the requirement and the deviation, and tests cover both sides of the limit."

**2.3** On the work item, choose **Create a pull request with GitHub Copilot** and select the repository `codecurrent-sandbox/pump-line-twin`.
> "I'm handing this to Copilot cloud agent. It works on its own branch in GitHub Actions, follows the repository's instructions, and opens a pull request. Nothing reaches `main` without our checks and review."

### 3. While Copilot works: the evidence chain (4 min)

**3.1** Open the latest Deploy run in the **Actions** tab and scroll to the summary.
> "Every run carries a traceability table: each requirement, its work item and the tests that verify it. Today REQ-EOL-014 shows *No tests yet*: nothing verifies it."

**3.2** Point at the four jobs: Test → Build and publish → Dev → Prod.
> "Every merge is tested again, built once into one container image, deployed to dev with a smoke test, and to prod only after an approval."

**3.3** Optional: show the attestation (**Actions → Attestations**, or the `Attest the build provenance` step).
> "The image is signed with its origin: this repository, this commit, this workflow. Dev and prod run exactly the same bits."

### 4. The pull request (4 min)

Open Copilot's pull request. If it isn't ready, use the backup pull request.

**4.1** Show the description, with `Fixes AB#1803`.
> "Copilot links the pull request to the requirement. On merge, Azure Boards closes the work item."

**4.2** Show **Files changed**: the new rule in `src/quality/rules.ts` and the tests named `REQ-EOL-014 …`.
> "One rule per requirement, named by its ID. The limit comes from the product specification and isn't typed in twice. The tests check below, at and above the limit, on both sides."

**4.3** Open the **Build and test** check and scroll to its summary.
> "Same table as before, but now REQ-EOL-014 shows its tests passing. That's the evidence, generated with the change."

**4.4** Show the Copilot code review comments and CodeQL. Resolve the threads.
> "Copilot reviewed the change, CodeQL scanned it, and the ruleset only allows the merge when the checks pass and every thread is resolved."

**4.5** In Azure Boards, set AB#1803 to **Resolved**, then **Merge** the pull request.
> "The requirement is implemented and verified, so I resolve it. The merge closes it."

Don't skip the Resolved step: `Fixes AB#` closes a requirement that is still Proposed with the reason *Rejected*.

### 5. To production (5 min)

**5.1** In **Actions**, open the new Deploy run.
> "The merge started the deployment: test again, build, attest, deploy to dev."

**5.2** When dev is green (about 3 minutes), open the dev dashboard. Point at the new gate after flow calibration; it's highlighted as new.
> "Dev now has a third gate, after flow calibration."

**5.3** In dev, switch on **Calibration drift**. Wait 30 seconds. Point at **Quarantined** climbing while **Out-of-spec shipped** stays at 0.
> "Same drift as before, but now the out-of-spec pumps drop into quarantine. Out-of-spec shipped stays at zero."

**5.4** In the cage, click a recent unit held by **REQ-EOL-014**. Units that failed the safety test are held by REQ-EOL-011 instead.
> "The record names the requirement and the measured value, for example *Flow deviation +6.20 % outside ±5 %*. An engineer knows exactly why this pump was held."

**5.5** Back in the Deploy run, the Prod job waits for review. Click **Review deployments → Approve and deploy**.
> "Production needs a human approval: the release sign-off, recorded with my name."

**5.6** When prod is green, switch to the prod dashboard. Calibration drift is still on from step 1.4: the open dashboard switches it back on after the restart. Point at the new gate and at Out-of-spec shipped staying at 0.

### 6. Close the loop (1 min)

**6.1** Open AB#1803 in Azure Boards: **Closed**, with the pull request and commits linked.
> "From requirement to production in minutes, and the evidence collected itself: the requirement, the code, the tests linked to it, the review, the approval and the signed build."

## If something goes wrong

| Problem | What to do |
|---|---|
| Copilot isn't done by step 4 | Use the backup pull request. Close the other one after the demo. |
| A check fails on Copilot's pull request | Show it as a feature: "the gate works". Switch to the backup pull request. |
| The Deploy run is slow | Talk through step 3.3 or the device history record while you wait. |
| The dashboard shows no new gate after the deployment | Reload the page; check that the header shows the new build. |

## After the demo

Reset the line so the next demo starts from the same place.

1. On the merged pull request, click **Revert**, then merge the revert pull request. Its Deploy run takes REQ-EOL-014 out of dev and, after your approval, prod.
2. In Azure Boards, set AB#1803 back to **Proposed**. The work item keeps its links to the old pull request and commits; that's fine.
3. Close the unused pull request, live or backup, and delete its branch.
4. In dev and prod, switch all faults off and click **Reset line**.
