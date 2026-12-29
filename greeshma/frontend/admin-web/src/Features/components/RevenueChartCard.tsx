import { useState } from 'react';
import { RevenuePoint } from '../../data/mockData';

interface RevenueChartCardProps {
  data: RevenuePoint[];
  totalLabel: string;
}

interface Coord {
  x: number;
  y: number;
  point: RevenuePoint;
}

function buildRoundedPolyline(points: Coord[], cornerRadius = 10): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1);

    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2);

    const r = Math.min(cornerRadius, len1 * 0.35, len2 * 0.35);

    const enterX = curr.x - (dx1 / len1) * r;
    const enterY = curr.y - (dy1 / len1) * r;
    const exitX = curr.x + (dx2 / len2) * r;
    const exitY = curr.y + (dy2 / len2) * r;

    path += ` L ${enterX.toFixed(2)} ${enterY.toFixed(2)}`;
    path += ` Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${exitX.toFixed(2)} ${exitY.toFixed(2)}`;
  }

  const last = points[points.length - 1];
  path += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return path;
}

export function RevenueChartCard({ data, totalLabel }: RevenueChartCardProps) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  if (data.length === 0) {
    return (
      <section className="surface-card" aria-label="Revenue overview">
        <div className="card-header">
          <div>
            <h2 className="card-title">Revenue (7 days)</h2>
            <p className="card-subtitle">No backend revenue history is available.</p>
          </div>
          <span className="revenue-total-label tabular-nums">{totalLabel}</span>
        </div>
      </section>
    );
  }

  const width = 640;
  const height = 190;
  const padLeft = 48;
  const padRight = 16;
  const plotWidth = width - padLeft - padRight;
  const baselineY = 166;
  const topY = 24;
  const midY = (topY + baselineY) / 2;
  const minVal = 1.15;
  const maxVal = 1.98;

  const coords: Coord[] = data.map((point, index) => {
    const x = padLeft + ((index + 0.5) / data.length) * plotWidth;
    const clamped = Math.max(minVal, Math.min(maxVal, point.amountLakhs));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    const y = baselineY - ratio * (baselineY - topY);
    return { x, y, point };
  });

  const linePath = buildRoundedPolyline(coords, 10);
  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPath = `${linePath} L ${lastCoord.x.toFixed(2)} ${baselineY} L ${firstCoord.x.toFixed(2)} ${baselineY} Z`;

  const activePoint = selectedDay
    ? coords.find((c) => c.point.day === selectedDay) ?? null
    : null;

  const totalCalls = data.reduce((sum, item) => sum + item.calls, 0);
  const peakPoint = data.reduce((best, item) =>
    item.amountLakhs > best.amountLakhs ? item : best,
  );
  const avgDaily = data.reduce((sum, item) => sum + item.amountLakhs, 0) / data.length;

  return (
    <section className="surface-card" aria-label="Revenue overview">
      <div className="card-header">
        <div>
          <h2 className="card-title">Revenue (7 days)</h2>
          <p className="card-subtitle">Daily platform revenue across Audio, Chat & Video</p>
        </div>
        <span className="revenue-total-label tabular-nums">{totalLabel}</span>
      </div>

      <div className="chart-container">
        {activePoint && (
          <div className="chart-tooltip tabular-nums">
            {activePoint.point.fullDay}: ₹{activePoint.point.amountLakhs.toFixed(2)}L ·{' '}
            {activePoint.point.calls} calls
          </div>
        )}

        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="7 day revenue line chart peaking at Today"
        >
          <defs>
            <linearGradient id="revenueAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.18" />
              <stop offset="70%" stopColor="#8B8396" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Y-axis labels */}
          <text x="0" y={topY + 4} fontSize="11" fill="#7B7467" fontWeight="500">
            ₹2.0L
          </text>
          <text x="0" y={midY + 4} fontSize="11" fill="#7B7467" fontWeight="500">
            ₹1.6L
          </text>
          <text x="0" y={baselineY + 4} fontSize="11" fill="#7B7467" fontWeight="500">
            ₹1.2L
          </text>

          {/* Dashed horizontal guide lines */}
          <line
            x1={padLeft}
            y1={topY}
            x2={width - padRight}
            y2={topY}
            stroke="#E6DFD5"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <line
            x1={padLeft}
            y1={midY}
            x2={width - padRight}
            y2={midY}
            stroke="#E6DFD5"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Solid baseline */}
          <line
            x1={padLeft}
            y1={baselineY}
            x2={width - padRight}
            y2={baselineY}
            stroke="#E4DDD2"
            strokeWidth="1"
          />

          {/* Hover vertical guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={topY}
              x2={activePoint.x}
              y2={baselineY}
              stroke="#D8D0C4"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Area fill & purple stroke */}
          <path d={areaPath} fill="url(#revenueAreaFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#6D28D9"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data point dots */}
          {coords.map((coord) => {
            const isSelected = activePoint?.point.day === coord.point.day;
            if (coord.point.isToday) {
              return (
                <circle
                  key={coord.point.day}
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 6 : 5}
                  fill="#C9971A"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              );
            }
            return (
              <circle
                key={coord.point.day}
                cx={coord.x}
                cy={coord.y}
                r={isSelected ? 5 : 3.5}
                fill={isSelected ? '#6D28D9' : '#FFFFFF'}
                stroke="#6D28D9"
                strokeWidth="2"
              />
            );
          })}

          {/* Invisible wide hit targets for hover/click */}
          {coords.map((coord) => (
            <rect
              key={coord.point.day}
              x={coord.x - plotWidth / (data.length * 2)}
              y={0}
              width={plotWidth / data.length}
              height={height}
              fill="transparent"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setSelectedDay(coord.point.day)}
              onMouseLeave={() => setSelectedDay(null)}
              onClick={() =>
                setSelectedDay((prev) => (prev === coord.point.day ? null : coord.point.day))
              }
            />
          ))}
        </svg>

        <div
          className="chart-days-row"
          style={{ paddingLeft: `${(padLeft / width) * 100}%`, paddingRight: `${(padRight / width) * 100}%` }}
        >
          {data.map((point) => {
            const isHighlighted = point.isToday || selectedDay === point.day;
            return (
              <button
                key={point.day}
                type="button"
                className={`chart-day-btn ${point.isToday ? 'chart-day-btn--today' : ''} ${isHighlighted ? 'chart-day-btn--selected' : ''
                  }`}
                onClick={() =>
                  setSelectedDay((prev) => (prev === point.day ? null : point.day))
                }
              >
                {point.day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="chart-footer-stats">
        <div className="chart-stat-item">
          <span className="chart-stat-label">Peak day</span>
          <span className="chart-stat-value tabular-nums">
            {peakPoint.fullDay} · ₹{peakPoint.amountLakhs.toFixed(2)}L
          </span>
        </div>
        <div className="chart-stat-item">
          <span className="chart-stat-label">Daily average</span>
          <span className="chart-stat-value tabular-nums">₹{avgDaily.toFixed(2)}L</span>
        </div>
        <div className="chart-stat-item">
          <span className="chart-stat-label">7-day volume</span>
          <span className="chart-stat-value tabular-nums">
            {totalCalls.toLocaleString()} calls
          </span>
        </div>
      </div>
    </section>
  );
}
