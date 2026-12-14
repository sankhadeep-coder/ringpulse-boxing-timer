import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  playCountdownTick,
  playRoundEndBell,
  playRoundStartBell,
  playSessionCompleteBell,
  playWarningClapper,
} from './audio/boxingAudio';
import { usePunchDetector } from './audio/usePunchDetector';
import { SessionReport } from './components/SessionReport';
import { SetupPanel } from './components/SetupPanel';
import { TimerArena } from './components/TimerArena';
import { analyzeBoxingSession } from './utils/coachingStats';
import { useWakeLock } from './utils/useWakeLock';

const HISTORY_KEY = 'ringpulse_boxing_history_v1';
const THEME_KEY = 'ringpulse_theme_v1';

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState('setup'); // 'setup' | 'arena' | 'report'
  const [theme, setTheme] = useState(loadTheme);
  useWakeLock(view === 'arena');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b0f17' : '#dc2626');
    }
  }, [theme]);

  const [config, setConfig] = useState({
    rounds: 10,
    roundSec: 180,
    restSec: 60,
    prepSec: 5,
    soundEnabled: true,
    warningClapper: true,
  });

  // Sensor configuration
  const [sensitivity, setSensitivity] = useState(62);
  const [cooldownMs, setCooldownMs] = useState(175);
  const [testHitCount, setTestHitCount] = useState(0);

  // Active workout state
  const [phase, setPhase] = useState('prep'); // 'prep' | 'fight' | 'rest'
  const [isPaused, setIsPaused] = useState(false);
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [phaseDuration, setPhaseDuration] = useState(5);

  const [currentRoundPunches, setCurrentRoundPunches] = useState(0);
  const [completedRounds, setCompletedRounds] = useState([]);
  const [isPulsing, setIsPulsing] = useState(false);
  const pulseTimerRef = useRef(null);

  const [activeReport, setActiveReport] = useState(null);
  const [history, setHistory] = useState(loadHistory);

  // Refs for accurate callback access inside timer & audio hooks
  const roundPunchTimestampsRef = useRef([]);
  const currentRoundPunchesRef = useRef(0);
  const completedRoundsRef = useRef([]);
  const phaseRef = useRef(phase);
  const isPausedRef = useRef(isPaused);
  const viewRef = useRef(view);
  const secondsLeftRef = useRef(secondsLeft);
  const phaseDurationRef = useRef(phaseDuration);
  const currentRoundRef = useRef(currentRound);

  useEffect(() => {
    currentRoundRef.current = currentRound;
  }, [currentRound]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => {
    phaseDurationRef.current = phaseDuration;
  }, [phaseDuration]);

  const registerPunch = useCallback(() => {
    if (viewRef.current === 'setup') {
      setTestHitCount((c) => c + 1);
      return;
    }

    if (viewRef.current !== 'arena' || phaseRef.current !== 'fight' || isPausedRef.current) {
      return;
    }

    const elapsedSec = Math.max(0, phaseDurationRef.current - secondsLeftRef.current);
    roundPunchTimestampsRef.current.push(elapsedSec);
    currentRoundPunchesRef.current += 1;
    setCurrentRoundPunches(currentRoundPunchesRef.current);
    setIsPulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setIsPulsing(false), 200);
  }, []);

  const isDetectorActive =
    view === 'setup' || (view === 'arena' && phase === 'fight' && !isPaused);

  const detector = usePunchDetector({
    isListeningActive: isDetectorActive,
    sensitivity,
    cooldownMs,
    onPunchDetected: registerPunch,
  });

  const saveSessionReport = useCallback((roundsList) => {
    const stats = analyzeBoxingSession(roundsList);
    if (!stats) return;

    setActiveReport(stats);
    setView('report');

    const entry = {
      id: Date.now(),
      createdAt: new Date().toISOString(),
      roundsCount: stats.totalRounds,
      totalPunches: stats.totalPunches,
      avgPPM: stats.avgPPM,
      stats,
    };

    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 15);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const commitCurrentRound = useCallback((roundNum, actualDuration) => {
    const entry = {
      round: roundNum,
      punches: currentRoundPunchesRef.current,
      durationSec: Math.max(1, actualDuration),
      punchTimestamps: [...roundPunchTimestampsRef.current],
    };
    const nextCompleted = [...completedRoundsRef.current, entry];
    completedRoundsRef.current = nextCompleted;
    setCompletedRounds(nextCompleted);

    currentRoundPunchesRef.current = 0;
    roundPunchTimestampsRef.current = [];
    setCurrentRoundPunches(0);
    return nextCompleted;
  }, []);

  const setTimerSeconds = useCallback((val) => {
    secondsLeftRef.current = val;
    setSecondsLeft(val);
  }, []);

  const advancePhase = useCallback(() => {
    const currPhase = phaseRef.current;

    if (currPhase === 'prep') {
      phaseRef.current = 'fight';
      phaseDurationRef.current = config.roundSec;
      setPhase('fight');
      setPhaseDuration(config.roundSec);
      setTimerSeconds(config.roundSec);
      playRoundStartBell(config.soundEnabled, detector.muteDetectorFor);
      return;
    }

    if (currPhase === 'fight') {
      const roundNum = currentRoundRef.current;
      const elapsed = Math.max(1, config.roundSec - secondsLeftRef.current);
      const actualDur = secondsLeftRef.current <= 0 ? config.roundSec : elapsed;
      const updated = commitCurrentRound(roundNum, actualDur);

      if (roundNum >= config.rounds) {
        playSessionCompleteBell(config.soundEnabled, detector.muteDetectorFor);
        saveSessionReport(updated);
      } else {
        playRoundEndBell(config.soundEnabled, detector.muteDetectorFor);
        phaseRef.current = 'rest';
        phaseDurationRef.current = config.restSec;
        setPhase('rest');
        setPhaseDuration(config.restSec);
        setTimerSeconds(config.restSec);
      }
      return;
    }

    if (currPhase === 'rest') {
      const nextRound = currentRoundRef.current + 1;
      currentRoundRef.current = nextRound;
      setCurrentRound(nextRound);
      phaseRef.current = 'fight';
      phaseDurationRef.current = config.roundSec;
      setPhase('fight');
      setPhaseDuration(config.roundSec);
      setTimerSeconds(config.roundSec);
      playRoundStartBell(config.soundEnabled, detector.muteDetectorFor);
    }
  }, [
    commitCurrentRound,
    config.restSec,
    config.roundSec,
    config.rounds,
    config.soundEnabled,
    detector.muteDetectorFor,
    saveSessionReport,
    setTimerSeconds,
  ]);

  // 1-second timer tick loop (ref-driven so React StrictMode never double-advances)
  useEffect(() => {
    if (view !== 'arena' || isPaused) return undefined;

    const timer = setInterval(() => {
      const next = secondsLeftRef.current - 1;

      if (phaseRef.current === 'fight' && config.warningClapper && next === 10) {
        playWarningClapper(config.soundEnabled, detector.muteDetectorFor);
      }

      if ((phaseRef.current === 'prep' || phaseRef.current === 'rest') && next > 0 && next <= 3) {
        playCountdownTick(config.soundEnabled, detector.muteDetectorFor);
      }

      if (next <= 0) {
        advancePhase();
      } else {
        setTimerSeconds(next);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [
    view,
    isPaused,
    config.warningClapper,
    config.soundEnabled,
    detector.muteDetectorFor,
    advancePhase,
    setTimerSeconds,
  ]);

  // Spacebar shortcut for manual punch counting during active fight
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && viewRef.current === 'arena' && phaseRef.current === 'fight' && !isPausedRef.current) {
        e.preventDefault();
        registerPunch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerPunch]);

  const startSession = async () => {
    // Request mic automatically if user hasn't enabled it yet (non-blocking if denied)
    if (detector.micStatus === 'idle') {
      await detector.startMicrophone();
    }

    currentRoundPunchesRef.current = 0;
    roundPunchTimestampsRef.current = [];
    completedRoundsRef.current = [];
    currentRoundRef.current = 1;
    setCurrentRoundPunches(0);
    setCompletedRounds([]);
    setCurrentRound(1);
    setIsPaused(false);
    setActiveReport(null);

    if (config.prepSec > 0) {
      phaseRef.current = 'prep';
      phaseDurationRef.current = config.prepSec;
      setPhase('prep');
      setPhaseDuration(config.prepSec);
      setTimerSeconds(config.prepSec);
    } else {
      phaseRef.current = 'fight';
      phaseDurationRef.current = config.roundSec;
      setPhase('fight');
      setPhaseDuration(config.roundSec);
      setTimerSeconds(config.roundSec);
      playRoundStartBell(config.soundEnabled, detector.muteDetectorFor);
    }

    viewRef.current = 'arena';
    setView('arena');
  };

  const handleFinishEarly = () => {
    let finalRounds = completedRoundsRef.current;
    if (phase === 'fight' && currentRoundPunchesRef.current > 0) {
      const elapsed = Math.max(1, config.roundSec - secondsLeftRef.current);
      finalRounds = commitCurrentRound(currentRound, elapsed);
    }
    if (finalRounds.length > 0) {
      playSessionCompleteBell(config.soundEnabled, detector.muteDetectorFor);
      saveSessionReport(finalRounds);
    } else {
      setView('setup');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-badge" aria-hidden="true" />
          <div>
            <h1 className="brand-name">RINGPULSE</h1>
            <div className="brand-sub">Boxing Timer &amp; Punch Counter</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn-outline"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          {view !== 'setup' && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => setView('setup')}
            >
              Setup
            </button>
          )}
        </div>
      </header>

      {view === 'setup' && (
        <SetupPanel
          config={config}
          onChangeConfig={setConfig}
          onStartSession={startSession}
          history={history}
          onOpenHistoryReport={(item) => {
            setActiveReport(item.stats);
            setView('report');
          }}
          onClearHistory={() => {
            setHistory([]);
            localStorage.removeItem(HISTORY_KEY);
          }}
          micProps={{
            micStatus: detector.micStatus,
            micError: detector.micError,
            liveLevel: detector.liveLevel,
            noiseFloorPct: detector.noiseFloorPct,
            thresholdPct: detector.thresholdPct,
            isCalibrating: detector.isCalibrating,
            testHitCount,
            isFlashing: detector.isFlashing,
            sensitivity,
            onSensitivityChange: setSensitivity,
            cooldownMs,
            onCooldownChange: setCooldownMs,
            onEnableMic: detector.startMicrophone,
            onStopMic: detector.stopMicrophone,
            onCalibrate: detector.calibrateNoiseFloor,
            onResetTestHits: () => setTestHitCount(0),
          }}
        />
      )}

      {view === 'arena' && (
        <TimerArena
          phase={phase}
          isPaused={isPaused}
          currentRound={currentRound}
          totalRounds={config.rounds}
          secondsLeft={secondsLeft}
          phaseDuration={phaseDuration}
          currentRoundPunches={currentRoundPunches}
          completedRounds={completedRounds}
          isPulsing={isPulsing}
          micStatus={detector.micStatus}
          liveLevel={detector.liveLevel}
          thresholdPct={detector.thresholdPct}
          onTogglePause={() => setIsPaused((p) => !p)}
          onSkipPhase={advancePhase}
          onManualPunch={registerPunch}
          onEnableMic={detector.startMicrophone}
          onFinishEarly={handleFinishEarly}
          onCancel={() => setView('setup')}
        />
      )}

      {view === 'report' && (
        <SessionReport
          stats={activeReport}
          onNewWorkout={startSession}
          onBackToSetup={() => setView('setup')}
        />
      )}
    </div>
  );
}
