import { Mic, MicOff, Sparkles } from 'lucide-react';

const SEGMENTS = 24;

export function MicCalibrator({
  micStatus,
  micError,
  liveLevel,
  noiseFloorPct,
  thresholdPct,
  isCalibrating,
  testHitCount,
  isFlashing,
  sensitivity,
  onSensitivityChange,
  cooldownMs,
  onCooldownChange,
  onEnableMic,
  onStopMic,
  onCalibrate,
  onResetTestHits,
}) {
  const litCount = Math.round((liveLevel / 100) * SEGMENTS);

  return (
    <section className="panel-box blue-corner" aria-label="Acoustic punch sensor">
      <div className="panel-head">
        <h2 className="panel-title">Punch Sensor</h2>
        <span
          className={`status-chip ${
            micStatus === 'ready'
              ? 'live'
              : micStatus === 'denied' || micStatus === 'error'
              ? 'blocked'
              : ''
          }`}
        >
          {micStatus === 'ready'
            ? 'Mic Live'
            : micStatus === 'requesting'
            ? 'Requesting'
            : micStatus === 'denied' || micStatus === 'error'
            ? 'Mic Blocked'
            : 'Mic Off'}
        </span>
      </div>

      <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', margin: '0 0 12px' }}>
        Counts bag or mitt impact spikes crossing the trigger marker. Clap or strike once to verify.
      </p>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {micStatus !== 'ready' ? (
          <button type="button" className="btn-outline" onClick={onEnableMic}>
            <Mic size={16} aria-hidden="true" />
            Enable Mic
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-outline"
              onClick={onCalibrate}
              disabled={isCalibrating}
            >
              <Sparkles size={16} aria-hidden="true" />
              {isCalibrating ? 'Listening…' : 'Calibrate Room'}
            </button>
            <button type="button" className="btn-outline" onClick={onStopMic}>
              <MicOff size={16} aria-hidden="true" />
              Mute Mic
            </button>
          </>
        )}
      </div>

      {micError && (
        <div
          role="alert"
          style={{
            marginTop: '10px',
            padding: '10px 12px',
            border: '1px solid var(--red-border)',
            background: 'var(--red-tint)',
            color: 'var(--red-corner)',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          {micError}
        </div>
      )}

      <div className={`vu-frame ${isFlashing ? 'hit' : ''}`}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.76rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <span>INPUT LEVEL</span>
          <span>
            TEST HITS: <strong style={{ color: 'var(--ink-primary)' }}>{testHitCount}</strong>
            {testHitCount > 0 && (
              <button
                type="button"
                onClick={onResetTestHits}
                style={{
                  marginLeft: '8px',
                  textDecoration: 'underline',
                  color: 'var(--ink-muted)',
                  fontSize: '0.74rem',
                  padding: '4px 6px',
                }}
              >
                Reset
              </button>
            )}
          </span>
        </div>

        <div className="vu-bars" aria-hidden="true">
          {Array.from({ length: SEGMENTS }, (_, i) => {
            const isLit = i < litCount;
            const zoneClass = !isLit
              ? ''
              : i >= 18
              ? 'hot'
              : i >= 12
              ? 'mid'
              : 'low';
            return <div key={i} className={`vu-bar ${zoneClass}`} />;
          })}
          <div
            className="vu-floor"
            style={{ left: `${Math.min(97, noiseFloorPct)}%` }}
            title="Ambient noise floor"
          />
          <div
            className="vu-thresh"
            style={{ left: `${Math.min(97, thresholdPct)}%` }}
            title="Punch trigger threshold"
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.68rem',
            color: 'var(--ink-muted)',
          }}
        >
          <span>Room Noise Floor</span>
          <span>Vertical Line: Punch Trigger</span>
        </div>
      </div>

      <div className="slider-row">
        <div className="slider-label-row">
          <label htmlFor="sens-range">Hit Sensitivity</label>
          <strong style={{ fontFamily: 'var(--font-mono)' }}>{sensitivity}%</strong>
        </div>
        <input
          id="sens-range"
          className="range-slider"
          type="range"
          min="15"
          max="95"
          value={sensitivity}
          onChange={(e) => onSensitivityChange(Number(e.target.value))}
        />
      </div>

      <div className="slider-row">
        <div className="slider-label-row">
          <label htmlFor="cool-range">Echo Cooldown</label>
          <strong style={{ fontFamily: 'var(--font-mono)' }}>{cooldownMs} ms</strong>
        </div>
        <input
          id="cool-range"
          className="range-slider"
          type="range"
          min="110"
          max="340"
          step="10"
          value={cooldownMs}
          onChange={(e) => onCooldownChange(Number(e.target.value))}
        />
      </div>
    </section>
  );
}
