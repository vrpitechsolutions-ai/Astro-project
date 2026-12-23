import { KpiMetric } from '../../data/mockData';

interface KpiStripProps {
  metrics: KpiMetric[];
}

export function KpiStrip({ metrics }: KpiStripProps) {
  return (
    <section className="kpi-grid" aria-label="Key metrics">
      {metrics.map((item) => (
        <div key={item.id} className="kpi-card">
          <div className="kpi-top-row">
            <span className="kpi-label">{item.label}</span>
            {item.hasLiveDot && <span className="live-dot live-dot--pulse" aria-label="Live" />}
          </div>
          <div className="kpi-value tabular-nums">{item.value}</div>
          {item.sublabel && <div className="kpi-sub">{item.sublabel}</div>}
        </div>
      ))}
    </section>
  );
}
