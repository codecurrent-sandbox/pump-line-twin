# Pump Line Twin documentation

These guides explain the project for people who don't work in manufacturing or medical devices.

> **Simulation for demonstration only.** PX-200 is a fictitious product and every value is synthetic. Where a guide mentions real-world practice, it explains what the twin stands for; it is not regulatory advice.

## Guides

| Guide | Explains |
|---|---|
| [The production line](production-line.md) | What the six stations do, the quality gates, the faults and the KPIs |
| [The delivery pipeline](delivery-pipeline.md) | What happens from a pull request to production, and how to read a Deploy run |
| [Compliance evidence](compliance-evidence.md) | Why every test carries a requirement ID, and what the build attestation proves |
| [Demos](demo/README.md) | Demo scripts with preparation, steps and talking points |

The requirements and their progress are on the [**Requirements** dashboard](https://dev.azure.com/edcenano/Pump%20Line%20Twin/_dashboards/dashboard/09622e44-c4bd-4e4b-bf53-bdc47f901d9e) in Azure Boards: counts, state charts, the open requirements and the requirements by feature.

## Diagrams

All diagrams are in [`diagrams/`](diagrams). Each one has an editable `.excalidraw` source and a `.png` export with the same name.

| Diagram | Type | Shows |
|---|---|---|
| [`architecture`](diagrams/architecture.png) | Architecture | How Azure Boards, GitHub, GitHub Actions and Azure fit together |
| [`production-line`](diagrams/production-line.png) | Process flow | The stations, gates, quarantine cage and presenter faults |
| [`unit-lifecycle`](diagrams/unit-lifecycle.png) | State diagram | The states one pump goes through on the line |
| [`delivery-pipeline`](diagrams/delivery-pipeline.png) | Pipeline | The pull request checks and the four jobs of a Deploy run |
| [`traceability`](diagrams/traceability.png) | Relationship map | How a requirement links to its rule, its tests and its evidence |
| [`build-provenance`](diagrams/build-provenance.png) | Flow | How the image is built, signed, deployed and verified |

To change a diagram, open its `.excalidraw` file in Excalidraw, edit it, then export it as PNG over the file with the same name. Keep text black and use the colors of the existing boxes.

## Glossary

| Term | Meaning |
|---|---|
| **Attestation** | A signed statement about an artifact. Here: which commit and workflow built the container image. |
| **Calibration** | Measuring how far a device is from its target and checking it is within the limit. For the PX-200: is 100 ml/h really 100 ml/h? |
| **Device history record (DHR)** | The record of how one serial number was built and tested: every station, every measurement, the final disposition. Medical device makers must keep one per unit. |
| **Digest** | A fingerprint (`sha256:…`) of a container image's content. Change one byte and the digest changes. |
| **Disposition** | What happened to a unit at the end: shipped or quarantined. |
| **End-of-line (EOL) test** | The last full functional and safety test before packing. |
| **First-pass yield (FPY)** | The share of units that pass every station the first time. In the twin it equals the quality factor of OEE. |
| **Infusion pump** | A hospital device that delivers fluid, such as medicine, into a patient at a set rate. |
| **Leakage current** | A small current that could flow through the device to the patient. It must stay below a safety limit. |
| **Occlusion alarm** | The alarm that goes off when the tube is blocked. |
| **OEE** | Overall equipment effectiveness: availability × performance × quality. 100 % means the line ran all the time, at full speed, with no rejects. |
| **OIDC** | OpenID Connect. GitHub Actions gets a short-lived token from GitHub and exchanges it with Azure, so the repository stores no Azure secrets. |
| **Provenance** | Where something came from. Build provenance names the source, the build steps and the builder of an artifact. |
| **Quarantine** | Taking a unit off the line so it can't ship until someone investigates it. |
| **Requirement traceability** | Linking each requirement to the code that implements it and the tests that prove it. |
| **SLSA** | Supply-chain Levels for Software Artifacts, a framework for build integrity. GitHub's build attestations use the SLSA provenance format. |
| **Throughput** | Units shipped per hour. |
| **UDI** | Unique Device Identification: the regulated barcode on a medical device's label. |
| **WIP** | Work in progress: units currently on the line. |
