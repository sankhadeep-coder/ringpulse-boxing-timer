import { FastForward, Flag, Mic, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { formatTime } from '../utils/formatTime';

const MINI_SEGMENTS = 16;

export function TimerArena({
  phase, // 'prep' | 'fight' | 'rest'
  isPaused,
  currentRound,
  totalRounds,
  secondsLeft,
  phaseDuration,
  currentRoundPunches,
  completedRounds,
  isPulsing,
  micStatus,
  liveLevel,
  thresholdPct,
  onTogglePause,
  onSkipPhase,
  onManualPunch,
  onEnableMic,
  onFinishEarly,
  onCancel,
}) {
  const progressPct =
    phaseDuration > 0 ? Math.max(0, Math.min(100, (secondsLeft / phaseDuration) * 100)) : 0;

  const phaseColor =
    phase === 'fight'
      ? 'var(--red-corner)'
      : phase === 'rest'
      ? 'var(--blue-corner)'
      : 'var(--prep-amber)';

  const completedPunches = completedRounds.reduce((s, r) => s + r.punches, 0);
  const sessionTotal = completedPunches + (phase === 'fight' ? currentRoundPunches : 0);

  const elapsedInRound = phase === 'fight' ? Math.max(1, phaseDuration - secondsLeft) : 1;
  const livePPM =
    phase === 'fight' && currentRoundPunches > 0
      ? ((currentRoundPunches / elapsedInRound) * 60).toFixed(1)
      : '0.0';

  const lastCompleted =
    completedRounds.length > 0 ? completedRounds[completedRounds.length - 1] : null;
  const prevCompleted =
    completedRounds.length > 1 ? completedRounds[completedRounds.length - 2] : null;

  const litSegs = Math.round((liveLevel / 100) * MINI_SEGMENTS);

  return (
    <div>
      <section className={`arena-board ${phase}`} aria-label="Live boxing timer">
        <div className="arena-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className={`phase-tag ${phase}`}>
              {isPaused
                ? 'Paused'
                : phase === 'fight'
                ? 'Fight'
                : phase === 'rest'
                ? 'Rest'
                : 'Get Ready'}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '1rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
              }}
            >
              ROUND {String(currentRound).padStart(2, '0')} / {String(totalRounds).padStart(2, '0')}
            </span>
          </div>

          {micStatus === 'ready' ? (
            <span className="status-chip live">
              {phase === 'fight' ? 'Mic Listening' : 'Mic Armed'}
            </span>
          ) : (
            <button type="button" className="btn-outline" onClick={onEnableMic}>
              <Mic size={15} aria-hidden="true" />
              Enable Mic
            </button>
          )}
        </div>

        {/* Wall Clock */}
        <div className="clock-zone">
          <div
            className="clock-big"
            style={{ color: phase === 'prep' ? 'var(--prep-amber)' : 'var(--ink-primary)' }}
          >
            {formatTime(secondsLeft)}
          </div>
          <div className="progress-rail">
            <div
              className="progress-fill"
              style={{ width: `${progressPct}%`, backgroundColor: phaseColor }}
            />
          </div>
        </div>

        {/* End-of-Round Recap during REST */}
        {phase === 'rest' && lastCompleted && (
          <div className="rest-recap-bar">
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  color: 'var(--blue-text)',
                }}
              >
                ROUND {lastCompleted.round} COMPLETE — {lastCompleted.punches} PUNCHES
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.78rem',
                  color: 'var(--ink-secondary)',
                }}
              >
                Pace:{' '}
                {lastCompleted.durationSec > 0
                  ? ((lastCompleted.punches / lastCompleted.durationSec) * 60).toFixed(1)
                  : '0.0'}{' '}
                PPM
                {prevCompleted && (
                  <>
                    {' '}
                    ·{' '}
                    {lastCompleted.punches - prevCompleted.punches >= 0
                      ? `+${lastCompleted.punches - prevCompleted.punches}`
                      : lastCompleted.punches - prevCompleted.punches}{' '}
                    vs R{prevCompleted.round}
                  </>
                )}
              </div>
            </div>

            <button type="button" className="btn-outline" onClick={onSkipPhase}>
              <FastForward size={15} aria-hidden="true" />
              Start Round {Math.min(totalRounds, currentRound + 1)}
            </button>
          </div>
        )}

        {/* Live Punch Counter + Telemetry */}
        <div className="arena-split">
          <div className={`punch-counter-pane ${isPulsing ? 'hit' : ''}`}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                opacity: 0.8,
              }}
            >
              {phase === 'rest' && lastCompleted
                ? `Round ${lastCompleted.round} Count`
                : `Round ${currentRound} Punches`}
            </div>

            <div className="punch-big-num">
              {String(
                phase === 'rest' && lastCompleted ? lastCompleted.punches : currentRoundPunches
              ).padStart(3, '0')}
            </div>

            <button
              type="button"
              className="btn-outline"
              style={{ width: '100%' }}
              disabled={phase !== 'fight' || isPaused}
              onClick={onManualPunch}
            >
              <Plus size={16} aria-hidden="true" />
              Log Punch (Space)
            </button>
          </div>

          <div className="telemetry-pane">
            <div className="stat-pair">
              <div className="stat-box">
                <div className="stat-box-label">Session Total</div>
                <div className="stat-box-val">{sessionTotal}</div>
              </div>
              <div className="stat-box">
                <div className="stat-box-label">Live Pace</div>
                <div className="stat-box-val">{livePPM}</div>
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  color: 'var(--ink-muted)',
                  marginBottom: '6px',
                }}
              >
                {micStatus === 'ready' ? 'SENSOR INPUT LEVEL' : 'MIC OFF · USE TAP OR SPACEBAR'}
              </div>
              <div
                className="vu-bars"
                style={{ gridTemplateColumns: `repeat(${MINI_SEGMENTS}, 1fr)`, height: '14px', margin: 0 }}
                aria-hidden="true"
              >
                {Array.from({ length: MINI_SEGMENTS }, (_, i) => {
                  const isLit = micStatus === 'ready' && i < litSegs;
                  const cls = !isLit ? '' : i >= 12 ? 'hot' : i >= 8 ? 'mid' : 'low';
                  return <div key={i} className={`vu-bar ${cls}`} />;
                })}
                {micStatus === 'ready' && (
                  <div
                    className="vu-thresh"
                    style={{ left: `${Math.min(96, thresholdPct)}%` }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dock */}
        <div className="arena-controls-bar">
          <button type="button" className="btn-outline" onClick={onTogglePause}>
            {isPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>

          <button type="button" className="btn-outline" onClick={onSkipPhase}>
            <FastForward size={15} aria-hidden="true" />
            {phase === 'prep' ? 'Start Now' : phase === 'fight' ? 'End Round' : 'Skip Rest'}
          </button>

          <button
            type="button"
            className="btn-outline"
            disabled={completedRounds.length === 0 && !(phase === 'fight' && currentRoundPunches > 0)}
            onClick={onFinishEarly}
          >
            <Flag size={15} aria-hidden="true" />
            Finish Stats
          </button>

          <button type="button" className="btn-outline danger" onClick={onCancel}>
            <RotateCcw size={15} aria-hidden="true" />
            Quit
          </button>
        </div>
      </section>

      {/* Round Strip */}
      <div className="rounds-strip" aria-label="Round progress">
        {Array.from({ length: totalRounds }, (_, idx) => {
          const roundNum = idx + 1;
          const doneObj = completedRounds.find((r) => r.round === roundNum);
          const isCurr = roundNum === currentRound && (phase === 'fight' || phase === 'prep');
          return (
            <div
              key={roundNum}
              className={`round-tile ${doneObj ? 'done' : isCurr ? 'active' : ''}`}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                R{String(roundNum).padStart(2, '0')}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 800, marginTop: '2px' }}>
                {doneObj ? doneObj.punches : isCurr ? currentRoundPunches : '--'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
