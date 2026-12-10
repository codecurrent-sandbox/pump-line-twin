# The production line

The twin simulates the last part of a factory: the **final assembly and test line** for the PX-200 infusion pump. The parts arrive ready-made. The line turns them into a tested, labelled pump in a box, or takes the unit off the line when it fails a check.

An infusion pump is the hospital device that delivers fluid, for example medicine, into a patient at a set rate such as 100 ml per hour. A pump that delivers too much or too little is a patient-safety problem, which is why the line measures and records so much.

![The PX-200 line: six stations from PCB test to packing, two quality gates with chutes into the quarantine cage, and the presenter faults](diagrams/production-line.png)

The diagram shows the two-gate demo baseline; the current line also has a gate after flow calibration.

## A unit's journey

A new unit enters the line about every 3.4 seconds and gets a serial number such as `PX200-2612-00042`. It then goes through six stations in a fixed order.

| # | Station | What it does | In plain words |
|---|---|---|---|
| 1 | **PCB functional test** | Measures the 5 V supply and runs the board's self-test | Is the circuit board alive? |
| 2 | **Firmware flash** | Loads the pump software and verifies its checksum. The released version is 4.2.1. | Install the software |
| 3 | **Final assembly** | Screws the housing shut (about 0.6 N·m torque) and seals it | Put the case on |
| 4 | **Flow calibration** | Runs the pump at 100 ml/h and measures what really comes out | Does it pump the right amount? The specification allows ±5 %. |
| 5 | **End-of-line safety test** | Checks the occlusion alarm (blocked tube), the air-in-line detector (air bubbles) and the leakage current (at most 100 µA) | Is it safe on a patient? |
| 6 | **Packing and labelling** | Prints the UDI label with the serial number and verifies it | Box it and label it |

Each station takes about 2.2 to 3.2 seconds, and every cycle varies by up to ±8 %. Between stations a unit rides the conveyor for about 1.3 seconds.

The life of a single unit, including waiting and blocking, is in the [unit lifecycle diagram](diagrams/unit-lifecycle.png).

## Quality gates and the quarantine cage

After some stations, a **quality gate** checks the result. A unit that fails a gate leaves the line through a chute into the red **quarantine cage** instead of moving on. In a real factory, quarantined units wait for an engineer to investigate them; they never ship by accident.

Each gate is one **quality rule** in [`src/quality/rules.ts`](../src/quality/rules.ts), named after the requirement it implements:

| Gate | Station | Quarantines a unit when |
|---|---|---|
| **REQ-FW-005** | Firmware flash | the flashed firmware isn't the released version 4.2.1 |
| **REQ-EOL-014** | Flow calibration | the measured flow deviation is outside ±5 %; exactly −5 % and +5 % pass |
| **REQ-EOL-011** | End-of-line safety test | the occlusion alarm or the air-in-line detection fails, or the leakage current is above 100 µA |

The dashboard draws each rule as a gate sign with a chute into the cage. A rule that the running build added since the previous build is highlighted, so a new gate stands out after a deployment.

### The flow-accuracy gate

Flow calibration applies **REQ-EOL-014** using the limit in the product specification. Units outside ±5 % go straight to quarantine, before the safety test and packing. Exactly −5 % and +5 % pass. The device history record names the requirement, measured deviation and limit, for example `Flow deviation +6.20 % outside ±5 %`.

With calibration drift on, **Quarantined** climbs while **Out-of-spec shipped** stays at 0. The [main demo](demo/requirement-to-production.md) walks through adding this gate to the baseline and resetting the demo afterwards.

## Device history record

Every unit has a **device history record (DHR)**: each station it visited, when, every measurement and the result. For a quarantined unit, the record also names the rule ID and the reason, for example:

```text
Firmware 4.3.0-rc2 is not the released version 4.2.1
```

Medical device makers must keep such a record for every unit they build, for years. The twin keeps its records in memory only, for the last 400 finished units, and loses them on **Reset line** or a restart. In the dashboard, click a unit or a serial number to open its record; the API returns it at `/api/units/<serial>`.

## Presenter faults

The footer of the dashboard switches faults on and off, so a presenter can show how the line reacts.

| Fault | What happens | What to point out |
|---|---|---|
| **Calibration drift** | The measured flow moves to about +5.5 % on average, so many pumps are out of specification | Gate REQ-EOL-014 catches them at calibration: **Quarantined** climbs and **Out-of-spec shipped** stays at 0 |
| **Wrong firmware image** | About a third of the units get the unreleased firmware `4.3.0-rc2` | Gate REQ-FW-005 catches every one; **Quarantined** climbs and first-pass yield drops |
| **Firmware station down** | The firmware station stops. The unit on it pauses and no new unit starts. | Units queue up in front of it. Each station accepts at most three incoming units, so the stations before it block in turn, and availability and OEE drop |

**Reset line** clears all units and counters. Active faults stay switched on.

## KPIs

The bar above the line shows the usual line KPIs:

| KPI | Meaning |
|---|---|
| **Throughput** | Units shipped per hour, over the last minute |
| **First-pass yield** | Shipped units ÷ all finished units (shipped + quarantined) |
| **OEE** | Overall equipment effectiveness = availability × performance × quality |
| **Shipped** / **Quarantined** | Units that left the line at the shipping dock or into the cage |
| **Out-of-spec shipped** | Shipped units whose flow deviation was outside ±5 %. It should be 0. |

The three OEE factors answer three questions:

- **Availability:** was the line running? Time with a station down counts against it.
- **Performance:** did it run at full speed? The ideal pace is the slowest step, one unit every 3.4 seconds.
- **Quality:** were the units good? Here: shipped ÷ finished.

A world-class line reaches about 85 % OEE.

## Where it lives in the code

| Part | File |
|---|---|
| Stations and their measurements | [`src/sim/stations.ts`](../src/sim/stations.ts) |
| Line timing, queues, blocking, faults and DHRs | [`src/sim/line.ts`](../src/sim/line.ts) |
| Product specification: released firmware, flow accuracy | [`src/sim/product.ts`](../src/sim/product.ts) |
| Quality rules | [`src/quality/rules.ts`](../src/quality/rules.ts) |
| KPIs | [`src/sim/kpis.ts`](../src/sim/kpis.ts) |
| Isometric dashboard | [`src/web/components/FactoryScene.tsx`](../src/web/components/FactoryScene.tsx) |
