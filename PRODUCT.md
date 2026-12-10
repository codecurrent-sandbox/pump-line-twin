# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Presenter:** a solution engineer who runs a 10–15 minute live demo of a requirements-to-deployment workflow and uses the twin as the visible payoff.
- **Audience:** about 40 medical-device R&D and IT engineers watching a Teams screen share, often on laptops and in a half-width window.
- **In the story:** line supervisors and quality engineers at the final assembly and end-of-line test line of an infusion pump, who need to see the line state, quality decisions and the record of each unit at a glance.

## Product Purpose

A believable digital twin of a medical-device assembly line, built as a sample application. It makes one requirement change visible after deployment: units outside the ±5 % flow accuracy specification are quarantined instead of shipped. Success means the audience sees the chain from an Azure Boards requirement, through a Copilot pull request and GitHub Actions, to a running change on Azure, and believes it.

## Positioning

Every quality decision the twin makes carries the requirement ID that demands it, and every rule is verified by tests named after that requirement. The twin is where traceability becomes visible on the shop floor.

## Operating Context

- Six stations in fixed order: PCB functional test, firmware flash, final assembly, flow calibration, end-of-line safety test, packing and labelling.
- Units carry serial numbers (PX200-YYMM-NNNNN) and a device history record with every station result.
- The presenter switches faults on and off during the demo: calibration drift, firmware station down, wrong firmware image.
- The running build shows its environment (dev or prod) and commit, so the audience can see a new version arrive.

## Capabilities and Constraints

- Server-side simulation is the single source of truth; the dashboard polls it.
- Single container on Azure Container Apps, one replica (in-memory state).
- No web fonts or CDNs: it must work on any network.
- English only.
- Quality rules live in code, one rule per requirement ID; the flow accuracy rule (REQ-EOL-014) quarantines units outside the product specification, including while calibration drift is on.

## Brand Commitments

- Product name "PX-200" is fictitious, as are all values.
- Every screen states "Simulation, not a medical device".
- No customer names or branding anywhere.

## Evidence on Hand

Synthetic simulation data only. There are no real devices, customers, measurements or benchmarks, and none may be implied.

## Product Principles

1. The line state must be readable in seconds over a compressed screen share.
2. Show quality decisions with their requirement ID, never as anonymous red.
3. The demo change must be unmistakable: before and after look different on screen.
4. Familiar plant-floor conventions beat novelty; nothing may look like a toy.

## Accessibility & Inclusion

High contrast and large, legible type because of video compression; state is never shown by color alone.
