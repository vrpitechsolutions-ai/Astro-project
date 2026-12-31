import { useState } from 'react';
import { AstrologerEntry } from '../../data/mockData';
import { StarIcon } from './Icons';

interface AstrologersCardProps {
  topRated: AstrologerEntry[];
  mostAnalysed: AstrologerEntry[];
  onSelectAstrologer: (astrologer: AstrologerEntry) => void;
}

type LeaderboardTab = 'top-rated' | 'most-analysed';

export function AstrologersCard({
  topRated,
  mostAnalysed,
  onSelectAstrologer,
}: AstrologersCardProps) {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('top-rated');
  const rows = activeTab === 'top-rated' ? topRated : mostAnalysed;

  return (
    <section className="surface-card" aria-label="Astrologers leaderboard">
      <div className="card-header">
        <h2 className="card-title">Astrologer Leaderboard</h2>
      </div>

      <div className="segmented-track" role="tablist" aria-label="Astrologer ranking mode">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'top-rated'}
          className={`segmented-tab ${activeTab === 'top-rated' ? 'segmented-tab--active' : ''}`}
          onClick={() => setActiveTab('top-rated')}
        >
          Top rated
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'most-analysed'}
          className={`segmented-tab ${activeTab === 'most-analysed' ? 'segmented-tab--active' : ''
            }`}
          onClick={() => setActiveTab('most-analysed')}
        >
          Most analysed
        </button>
      </div>

      <div className="list-rows">
        {rows.map((astrologer, index) => {
          const rank = index + 1;
          return (
            <button
              key={astrologer.id}
              type="button"
              className="list-row list-row--interactive"
              onClick={() => onSelectAstrologer(astrologer)}
            >
              <span className="row-left">
                <span className={`rank-slot ${rank === 1 ? 'rank-slot--top' : ''}`}>{rank}</span>
                <span style={{ minWidth: 0 }}>
                  <div className="row-name">{astrologer.name}</div>
                  <div className="row-sub">{astrologer.specialty}</div>
                </span>
              </span>

              <span className="call-right">
                <span
                  className={`status-pill ${astrologer.status === 'Online' ? 'status-pill--online' : ''
                    }`}
                >
                  {astrologer.status}
                </span>
                {activeTab === 'top-rated' ? (
                  <span className="rating-group tabular-nums">
                    <StarIcon />
                    <span className="rating-value">{astrologer.rating.toFixed(1)}</span>
                  </span>
                ) : (
                  <span className="metric-sub tabular-nums">{astrologer.analysedCount} calls</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
