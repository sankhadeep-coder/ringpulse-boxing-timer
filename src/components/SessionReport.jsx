import { ArrowLeft, Download, RotateCcw } from 'lucide-react';
import { formatTime } from '../utils/formatTime';

export function SessionReport({ stats, onNewWorkout, onBackToSetup }) {
  if (!stats) return null;

  const maxPunches = Math.max(1, ...stats.rounds.map((r) => r.punches));
  const avgPct = Math.min(96, Math.max(4, Math.round((stats.avgPunchesPerRound / maxPunches) * 100)));

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(stats, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ringpulse-bout-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="report-stack">
      <section className="report-hero" aria-label="Session summary">
        <div>
          <div className="brand-sub" style={{ color: 'var(--red-corner)', marginBottom: '4px' }}>
            Bout Scorecard · {stats.totalRounds} Rounds
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.1rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              lineHeight: 1,
              margin: 0,
            }}
          >
            SESSION COMPLETE
          </h2>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              color: 'var(--ink-secondary)',
              marginTop: '6px',
            }}
          >
            Work Time {formatTime(stats.totalActiveSeconds)} · Best Round: R{stats.bestRound.round} (
            {stats.bestRound.punches} punches)
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn-outline" onClick={handleExport}>
            <Download size={15} aria-hidden="true" />
            Export JSON
          </button>
          <button type="button" className="btn-outline" onClick={onBackToSetup}>
            <ArrowLeft size={15} aria-hidden="true" />
            Setup
          </button>
          <button
            type="button"
            className="btn-cta"
            style={{ width: 'auto', minHeight: '44px', padding: '0 18px', fontSize: '1.1rem' }}
            onClick={onNewWorkout}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Train Again
          </button>
        </div>
      </section>

      {/* Headline KPIs */}
      <div className="kpi-strip">
        <div className="kpi-tile" style={{ borderTop: '3px solid var(--red-corner)' }}>
          <span className="dial-label">Total Punches</span>
          <div className="kpi-num" style={{ color: 'var(--red-corner)' }}>
            {stats.totalPunches}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Across {stats.totalRounds} rounds
          </div>
        </div>

        <div className="kpi-tile">
          <span className="dial-label">Avg / Round</span>
          <div className="kpi-num">{stats.avgPunchesPerRound}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Peak R{stats.bestRound.round}: {stats.bestRound.punches} hits
          </div>
        </div>

        <div className="kpi-tile" style={{ borderTop: '3px solid var(--blue-corner)' }}>
          <span className="dial-label">Average Pace</span>
          <div className="kpi-num" style={{ color: 'var(--blue-corner)' }}>{stats.avgPPM}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Punches per minute
          </div>
        </div>

        <div className="kpi-tile">
          <span className="dial-label">Consistency</span>
          <div className="kpi-num" style={{ color: 'var(--ink-primary)' }}>
            {stats.consistencyScore}%
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            {stats.totalRounds >= 2
              ? `2nd half ${stats.staminaDeltaPct >= 0 ? '+' : ''}${stats.staminaDeltaPct}%`
              : 'Single round'}
          </div>
        </div>
      </div>

      {/* Round Output Chart & Scorecard Table */}
      <section className="panel-box" aria-label="Round by round breakdown">
        <div className="panel-head">
          <h3 className="panel-title">Punches Per Round</h3>
          <span className="panel-meta">AVG {stats.avgPunchesPerRound} / RD</span>
        </div>

        <div className="chart-stage" role="img" aria-label="Bar chart showing punches per round">
          {stats.totalPunches > 0 && (
            <div
              className="chart-avg-line"
              style={{ bottom: `${Math.round(8 + 20 + (avgPct / 100) * 125)}px` }}
            >
              <span className="chart-avg-tag">AVG {stats.avgPunchesPerRound}</span>
            </div>
          )}

          {stats.rounds.map((r) => {
            const pct = Math.max(4, Math.round((r.punches / maxPunches) * 100));
            const isPeak = r.round === stats.bestRound.round && stats.totalRounds > 1 && r.punches > 0;
            const isLow =
              r.round === stats.worstRound.round &&
              stats.totalRounds > 1 &&
              stats.bestRound.punches !== stats.worstRound.punches;

            return (
              <div key={r.round} className="chart-col">
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: '32px', justifyContent: 'flex-end' }}>
                  {isPeak && (
                    <span className="chart-badge" style={{ color: 'var(--red-corner)' }}>
                      PEAK
                    </span>
                  )}
                  {isLow && (
                    <span className="chart-badge" style={{ color: 'var(--ink-muted)' }}>
                      LOW
                    </span>
                  )}
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', fontWeight: 700 }}>
                    {r.punches}
                  </span>
                </div>
                <div className="chart-bar-track">
                  <div
                    className={`chart-col-bar ${isPeak ? 'peak' : isLow ? 'low' : ''}`}
                    style={{ height: `${pct}%` }}
                    title={`Round ${r.round}: ${r.punches} punches (${r.ppm} PPM)`}
                  />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  R{r.round}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="score-table">
            <thead>
              <tr>
                <th>Round</th>
                <th>Punches</th>
                <th>Pace (PPM)</th>
                <th>vs Avg</th>
                <th>5s Burst</th>
                <th>Max Gap</th>
              </tr>
            </thead>
            <tbody>
              {stats.rounds.map((r) => (
                <tr key={r.round}>
                  <td style={{ fontWeight: 700 }}>Round {r.round}</td>
                  <td style={{ fontWeight: 800, color: 'var(--ink-primary)' }}>{r.punches}</td>
                  <td>{r.ppm}</td>
                  <td
                    style={{
                      color:
                        r.deltaFromAvg > 0
                          ? 'var(--blue-corner)'
                          : r.deltaFromAvg < 0
                          ? 'var(--red-corner)'
                          : 'var(--ink-muted)',
                      fontWeight: 700,
                    }}
                  >
                    {r.deltaFromAvg > 0 ? `+${r.deltaFromAvg}` : r.deltaFromAvg}
                  </td>
                  <td>{r.fastestBurst5s} hits</td>
                  <td>{r.maxGapSec}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Areas of Improvement */}
      <section className="panel-box" aria-label="Areas of improvement and coaching feedback">
        <div className="panel-head">
          <h3 className="panel-title">Areas of Improvement</h3>
          <span className="panel-meta">{stats.insights.length} NOTES</span>
        </div>

        <div className="callout-stack">
          {stats.insights.map((item, i) => (
            <div key={i} className={`callout-card ${item.type}`}>
              <div className="callout-num">{String(i + 1).padStart(2, '0')}</div>
              <div className="callout-content">
                <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '4px' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginBottom: '8px' }}>
                  {item.detail}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.78rem',
                    color: 'var(--ink-primary)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-grid)',
                    padding: '8px 10px',
                  }}
                >
                  DRILL: {item.drill}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
