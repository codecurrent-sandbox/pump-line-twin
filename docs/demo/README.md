# Demos

| Demo | Length | Audience | Shows |
|---|---|---|---|
| [From requirement to production, with evidence](requirement-to-production.md) | 15–20 min | Manufacturing, medtech, regulated industries; engineering leads | Copilot cloud agent implements a requirement from Azure Boards; CI proves it with traceability; the change deploys through dev and an approved prod |

## More ideas

Each idea starts from a proposed requirement in Azure Boards or from what already runs. They aren't written up yet.

| Idea | Shows | Starting point |
|---|---|---|
| **Station-down alarm** | Agent mode in the IDE, behavior over time | REQ-ALM-020 (AB#1804): switch on **Firmware station down**; an alert should appear after 30 seconds |
| **Audit export** | A small feature from requirement to pull request | REQ-DHR-002 (AB#1806): download one unit's device history record as JSON |
| **Traceability for auditors** | Requirement → test → evidence → release, without spreadsheets | A Deploy run's summary and `test-evidence` artifact |
| **Secure supply chain** | OIDC without secrets, build attestation, one image promoted by digest | `deploy.yml`, the prod approval, `gh attestation verify` |
| **Copilot code review** | Review catches a wrong limit | A pull request that uses 0.5 instead of 5 % |
| **Onboarding** | Copilot Chat explains an unfamiliar domain | Ask "What happens on this production line?" |
| **Root cause analysis** | Debugging with Copilot | Switch on **Wrong firmware image** and ask why the yield dropped |
