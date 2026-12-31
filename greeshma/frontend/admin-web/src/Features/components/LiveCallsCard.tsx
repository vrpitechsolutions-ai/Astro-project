import { LiveCallEntry } from '../../data/mockData';

interface LiveCallsCardProps {
  calls: LiveCallEntry[];
  elapsedDelta: number;
  onSelectCall: (call: LiveCallEntry) => void;
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LiveCallsCard({
  calls,
  elapsedDelta,
  onSelectCall,
}: LiveCallsCardProps) {
  return (
    <section className="surface-card" aria-label="Live calls">
      <div className="card-header">
        <div className="card-title-group">
          <h2 className="card-title">Live calls</h2>
          <span className="live-dot live-dot--pulse" aria-hidden="true" />
        </div>
      </div>

      <div className="web-table-wrap">
        <table className="web-table">
          <thead>
            <tr>
              <th>Session</th>
              <th>Topic</th>
              <th>Channel</th>
              <th>Quality</th>
              <th style={{ textAlign: 'right' }}>Elapsed</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {calls.map((call) => (
              <tr
                key={call.id}
                className="web-table-row--clickable"
                onClick={() => onSelectCall(call)}
              >
                <td>
                  <div className="row-name">
                    {call.clientName} – {call.astrologerName}
                  </div>
                </td>
                <td className="subview-subtitle">{call.topic}</td>
                <td>
                  <span
                    className={`channel-pill ${call.channel === 'Video (special)' ? 'channel-pill--special' : ''
                      }`}
                  >
                    {call.channel}
                  </span>
                </td>
                <td>
                  <span className="status-pill status-pill--online">{call.quality}</span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="call-duration tabular-nums">
                    {formatDuration(call.initialSeconds + elapsedDelta)}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="table-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCall(call);
                    }}
                  >
                    Inspect
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
