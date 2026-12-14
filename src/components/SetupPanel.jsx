import { Minus, Play, Plus, Trash2 } from 'lucide-react';
import { formatTime } from '../utils/formatTime';
import { MicCalibrator } from './MicCalibrator';

const PRESETS = [
  { id: 'pro10', label: '10×3:00 Pro', rounds: 10, roundSec: 180, restSec: 60, prepSec: 5 },
  { id: 'bag10', label: '10×2:00 Bag', rounds: 10, roundSec: 120, restSec: 45, prepSec: 5 },
  { id: 'amateur3', label: '3×3:00 Amt', rounds: 3, roundSec: 180, restSec: 60, prepSec: 5 },
  { id: 'hiit6', label: '6×1:30 HIIT', rounds: 6, roundSec: 90, restSec: 30, prepSec: 5 },
  { id: 'quick', label: '3×0:15 Test', rounds: 3, roundSec: 15, restSec: 8, prepSec: 3 },
];

export function SetupPanel({
  config,
  onChangeConfig,
  micProps,
  onStartSession,
  history,
  onOpenHistoryReport,
  onClearHistory,
}) {
  const activePreset = PRESETS.find(
    (p) =>
      p.rounds === config.rounds &&
      p.roundSec === config.roundSec &&
      p.restSec === config.restSec
  )?.id;

  const updateField = (key, delta, min, max) => {
    onChangeConfig({
      ...config,
      [key]: Math.min(max, Math.max(min, config[key] + delta)),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="setup-grid">
        {/* Left: Timer Setup */}
        <section className="panel-box red-corner" aria-label="Round timer setup">
          <div className="panel-head">
            <h2 className="panel-title">Round Timer</h2>
            <span className="panel-meta">{formatTime(config.rounds * config.roundSec)} WORK</span>
          </div>

          <div className="preset-grid">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`preset-btn ${activePreset === p.id ? 'active' : ''}`}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    rounds: p.rounds,
                    roundSec: p.roundSec,
                    restSec: p.restSec,
                    prepSec: p.prepSec,
                  })
                }
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="dial-grid">
            <div className="dial-card">
              <span className="dial-label">Rounds</span>
              <div className="dial-row">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Decrease rounds"
                  onClick={() => updateField('rounds', -1, 1, 15)}
                  disabled={config.rounds <= 1}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="dial-value">{String(config.rounds).padStart(2, '0')}</span>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Increase rounds"
                  onClick={() => updateField('rounds', 1, 1, 15)}
                  disabled={config.rounds >= 15}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="dial-card">
              <span className="dial-label">Round Time</span>
              <div className="dial-row">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Decrease round duration"
                  onClick={() => updateField('roundSec', -15, 10, 600)}
                  disabled={config.roundSec <= 10}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="dial-value">{formatTime(config.roundSec)}</span>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Increase round duration"
                  onClick={() => updateField('roundSec', 15, 10, 600)}
                  disabled={config.roundSec >= 600}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="dial-card">
              <span className="dial-label">Rest Time</span>
              <div className="dial-row">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Decrease rest duration"
                  onClick={() => updateField('restSec', -5, 5, 180)}
                  disabled={config.restSec <= 5}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="dial-value">{formatTime(config.restSec)}</span>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Increase rest duration"
                  onClick={() => updateField('restSec', 5, 5, 180)}
                  disabled={config.restSec >= 180}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="dial-card">
              <span className="dial-label">Prep Countdown</span>
              <div className="dial-row">
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Decrease prep countdown"
                  onClick={() => updateField('prepSec', -5, 0, 30)}
                  disabled={config.prepSec <= 0}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="dial-value">{String(config.prepSec).padStart(2, '0')}s</span>
                <button
                  type="button"
                  className="step-btn"
                  aria-label="Increase prep countdown"
                  onClick={() => updateField('prepSec', 5, 0, 30)}
                  disabled={config.prepSec >= 30}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="switch-grid">
            <button
              type="button"
              className={`switch-btn ${config.soundEnabled ? 'on' : ''}`}
              aria-pressed={config.soundEnabled}
              onClick={() =>
                onChangeConfig({ ...config, soundEnabled: !config.soundEnabled })
              }
            >
              <span>Ringside Bell</span>
              <span className="switch-dot" />
            </button>

            <button
              type="button"
              className={`switch-btn ${config.warningClapper ? 'on' : ''}`}
              aria-pressed={config.warningClapper}
              onClick={() =>
                onChangeConfig({ ...config, warningClapper: !config.warningClapper })
              }
            >
              <span>10s Clapper</span>
              <span className="switch-dot" />
            </button>
          </div>

          <button type="button" className="btn-cta" onClick={onStartSession}>
            <Play size={20} fill="currentColor" aria-hidden="true" />
            Start {config.rounds}-Round Bout
          </button>
        </section>

        {/* Right: Punch Sensor */}
        <MicCalibrator {...micProps} />
      </div>

      {/* Saved Sessions */}
      {history.length > 0 && (
        <section className="panel-box" aria-label="Recent workouts">
          <div className="panel-head">
            <h2 className="panel-title">Recent Sessions</h2>
            <button
              type="button"
              className="btn-outline"
              style={{ minHeight: '36px', padding: '0 10px', fontSize: '0.82rem' }}
              onClick={onClearHistory}
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear History
            </button>
          </div>

          <div className="history-list">
            {history.slice(0, 5).map((item) => (
              <div key={item.id} className="history-item">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                    {item.roundsCount} Rounds · {item.totalPunches} Punches ({item.avgPPM} PPM)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {new Date(item.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => onOpenHistoryReport(item)}
                >
                  Open Scorecard
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
