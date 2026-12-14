import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Acoustic punch detector powered by Web Audio API.
 * Combines transient RMS/peak detection with low-mid frequency impact weighting
 * (heavy bag / mitt thud signature) and an adaptive ambient noise floor.
 */
export function usePunchDetector({
  isListeningActive,
  sensitivity = 62, // 1..100 (higher = more sensitive, lower threshold)
  cooldownMs = 175,
  onPunchDetected,
}) {
  const [micStatus, setMicStatus] = useState('idle'); // 'idle' | 'requesting' | 'ready' | 'denied' | 'error'
  const [micError, setMicError] = useState('');
  const [liveLevel, setLiveLevel] = useState(0); // 0..100
  const [noiseFloorPct, setNoiseFloorPct] = useState(4); // 0..100
  const [thresholdPct, setThresholdPct] = useState(24); // 0..100
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const flashTimerRef = useRef(null);

  const isListeningRef = useRef(isListeningActive);
  const sensitivityRef = useRef(sensitivity);
  const cooldownRef = useRef(cooldownMs);
  const onPunchRef = useRef(onPunchDetected);

  const noiseFloorRef = useRef(0.015);
  const prevRmsRef = useRef(0);
  const lastPunchAtRef = useRef(0);
  const muteUntilRef = useRef(0);
  const calibratingRef = useRef(false);
  const calibSamplesRef = useRef([]);

  useEffect(() => {
    isListeningRef.current = isListeningActive;
  }, [isListeningActive]);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    cooldownRef.current = cooldownMs;
  }, [cooldownMs]);

  useEffect(() => {
    onPunchRef.current = onPunchDetected;
  }, [onPunchDetected]);

  // Ignore acoustic input briefly when the app plays a bell/clapper sound
  const muteDetectorFor = useCallback((ms) => {
    const target = performance.now() + ms;
    if (target > muteUntilRef.current) {
      muteUntilRef.current = target;
    }
  }, []);

  const stopMicrophone = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (flashTimerRef.current) {
      clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicStatus('idle');
    setLiveLevel(0);
  }, []);

  const startMicrophone = useCallback(async () => {
    if (micStatus === 'ready' || micStatus === 'requesting') return true;
    setMicStatus('requesting');
    setMicError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.12;

      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;

      const timeData = new Float32Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const binHz = ctx.sampleRate / analyser.fftSize;
      // Heavy bag / mitt punch impact energy is concentrated in ~60–750 Hz (thud + leather snap)
      const lowBin = Math.max(1, Math.floor(60 / binHz));
      const impactEndBin = Math.min(freqData.length - 1, Math.ceil(750 / binHz));
      const voiceHighEndBin = Math.min(freqData.length - 1, Math.ceil(4000 / binHz));

      let uiTick = 0;

      const analyze = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getFloatTimeDomainData(timeData);
        analyserRef.current.getByteFrequencyData(freqData);

        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const val = timeData[i];
          sumSq += val * val;
          const abs = Math.abs(val);
          if (abs > peak) peak = abs;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // Compute spectral impact weight: ratio of 60-750Hz energy vs overall 60-4000Hz energy
        let impactSum = 0;
        let totalSum = 0;
        for (let b = lowBin; b <= voiceHighEndBin; b += 1) {
          const mag = freqData[b];
          totalSum += mag;
          if (b <= impactEndBin) {
            impactSum += mag;
          }
        }
        const impactRatio = totalSum > 20 ? impactSum / totalSum : 0.5;
        // Boost score slightly when low-mid punch thud dominates, dampen pure high-pitch noise
        const spectralBoost = 0.72 + impactRatio * 0.55;
        const effectiveRms = rms * spectralBoost;

        // Map sensitivity (1..100) to minimum RMS trigger & noise multiplier
        const normSens = (100 - sensitivityRef.current) / 99;
        const minRms = 0.022 + normSens * 0.24;
        const noiseMultiplier = 2.1 + normSens * 3.3;

        if (calibratingRef.current) {
          calibSamplesRef.current.push(effectiveRms);
        } else {
          // Adaptive noise floor: slowly track ambient noise when signal isn't spiking
          if (effectiveRms < noiseFloorRef.current * 2.0) {
            noiseFloorRef.current = noiseFloorRef.current * 0.96 + effectiveRms * 0.04;
          }
        }

        const adaptiveThreshold = Math.max(
          minRms,
          noiseFloorRef.current * noiseMultiplier
        );

        const now = performance.now();
        // Sharp attack onset: sudden jump over previous frame or high crest factor (peak / rms)
        const crestFactor = rms > 0.001 ? peak / rms : 0;
        const isSharpTransient =
          effectiveRms - prevRmsRef.current > minRms * 0.3 ||
          (crestFactor > 2.6 && peak > adaptiveThreshold * 1.35);

        const pastCooldown = now - lastPunchAtRef.current >= cooldownRef.current;
        const notMuted = now >= muteUntilRef.current;

        if (
          !calibratingRef.current &&
          isListeningRef.current &&
          notMuted &&
          pastCooldown &&
          effectiveRms > adaptiveThreshold &&
          isSharpTransient
        ) {
          lastPunchAtRef.current = now;
          setIsFlashing(true);
          if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
          flashTimerRef.current = setTimeout(() => setIsFlashing(false), 240);
          onPunchRef.current?.({
            intensity: Math.min(1, peak / Math.max(0.08, adaptiveThreshold * 2.5)),
            rms: effectiveRms,
            peak,
          });
        }

        prevRmsRef.current = effectiveRms;

        // Throttle React meter updates to ~20fps for smooth mobile performance
        uiTick += 1;
        if (uiTick % 3 === 0) {
          const scale = (v) => Math.min(100, Math.round(Math.pow(v / 0.45, 0.55) * 100));
          setLiveLevel(scale(Math.max(effectiveRms * 1.2, peak * 0.65)));
          setNoiseFloorPct(scale(noiseFloorRef.current));
          setThresholdPct(scale(adaptiveThreshold));
        }

        rafRef.current = requestAnimationFrame(analyze);
      };

      setMicStatus('ready');
      rafRef.current = requestAnimationFrame(analyze);
      return true;
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setMicStatus('denied');
        setMicError('Microphone permission denied. Allow mic access or use manual tap/Spacebar.');
      } else {
        setMicStatus('error');
        setMicError(err?.message || 'Unable to access microphone.');
      }
      return false;
    }
  }, [micStatus]);

  const calibrateNoiseFloor = useCallback(() => {
    if (micStatus !== 'ready' || calibratingRef.current) return;
    calibratingRef.current = true;
    calibSamplesRef.current = [];
    setIsCalibrating(true);

    setTimeout(() => {
      const samples = calibSamplesRef.current;
      if (samples.length > 0) {
        const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
        noiseFloorRef.current = Math.max(0.005, avg * 1.15);
      }
      calibratingRef.current = false;
      setIsCalibrating(false);
    }, 1800);
  }, [micStatus]);

  useEffect(() => {
    return () => {
      stopMicrophone();
    };
  }, [stopMicrophone]);

  return {
    micStatus,
    micError,
    liveLevel,
    noiseFloorPct,
    thresholdPct,
    isCalibrating,
    isFlashing,
    startMicrophone,
    stopMicrophone,
    calibrateNoiseFloor,
    muteDetectorFor,
  };
}
