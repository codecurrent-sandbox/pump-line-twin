import type { Kpis } from '../../sim/types';
import { pct } from '../format';

const percent = (v: number | null) => (v === null ? '—' : (v * 100).toFixed(1));

interface Props {
  kpis: Kpis;
  specPct: number;
}

export function KpiBar({ kpis, specPct }: Props) {
  const items = [
    { label: 'Throughput', value: kpis.throughputPerHour.toLocaleString('en-US'), unit: 'units / h' },
    { label: 'First-pass yield', value: percent(kpis.firstPassYield), unit: kpis.firstPassYield === null ? undefined : '%' },
    {
      label: 'OEE',
      value: percent(kpis.oee),
      unit: kpis.oee === null ? undefined : '%',
      title: `Availability ${pct(kpis.availability, 0)} · performance ${pct(kpis.performance, 0)} · quality ${pct(kpis.quality, 0)}`,
    },
    { label: 'Shipped', value: String(kpis.shipped), unit: 'units' },
    { label: 'Quarantined', value: String(kpis.quarantined), unit: 'units', tone: kpis.quarantined > 0 ? 'warn' : '' },
    {
      label: 'Out-of-spec shipped',
      value: String(kpis.outOfSpecShipped),
      unit: `flow > ±${specPct} %`,
      tone: kpis.outOfSpecShipped > 0 ? 'bad' : '',
    },
  ];
  return (
    <section className="kpis" aria-label="Line KPIs">
      {items.map((k) => (
        <div key={k.label} className={`kpi${k.tone ? ` kpi--${k.tone}` : ''}`} title={k.title}>
          <span className="kpi-label">{k.label}</span>
          <span className="kpi-value">{k.value}</span>
          {k.unit && <span className="kpi-unit">{k.unit}</span>}
        </div>
      ))}
    </section>
  );
}
