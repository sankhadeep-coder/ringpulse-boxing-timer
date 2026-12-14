// Post-session analytics and data-driven boxing coaching engine

export function analyzeBoxingSession(roundsData) {
  if (!roundsData || roundsData.length === 0) {
    return null;
  }

  const totalRounds = roundsData.length;
  const totalPunches = roundsData.reduce((sum, r) => sum + r.punches, 0);
  const totalActiveSeconds = roundsData.reduce((sum, r) => sum + r.durationSec, 0);

  const avgPunchesPerRound = totalRounds > 0 ? totalPunches / totalRounds : 0;
  const avgPPM = totalActiveSeconds > 0 ? (totalPunches / totalActiveSeconds) * 60 : 0;

  let bestRound = roundsData[0];
  let worstRound = roundsData[0];
  roundsData.forEach((r) => {
    if (r.punches > bestRound.punches) bestRound = r;
    if (r.punches < worstRound.punches) worstRound = r;
  });

  // Compute round-level metrics
  const enrichedRounds = roundsData.map((r) => {
    const ppm = r.durationSec > 0 ? (r.punches / r.durationSec) * 60 : 0;
    const deltaFromAvg = r.punches - avgPunchesPerRound;

    // Analyze punch spacing (gaps & fastest 5-second burst)
    let maxGapSec = 0;
    let fastestBurstCount = r.punches > 0 ? 1 : 0;
    const ts = r.punchTimestamps || [];
    if (ts.length > 0) {
      // Gap from round start (0) to first punch
      maxGapSec = Math.max(maxGapSec, ts[0]);
      for (let i = 1; i < ts.length; i += 1) {
        maxGapSec = Math.max(maxGapSec, ts[i] - ts[i - 1]);
      }
      maxGapSec = Math.max(maxGapSec, Math.max(0, r.durationSec - ts[ts.length - 1]));

      // Sliding 5-second window for peak combo burst
      let left = 0;
      for (let right = 0; right < ts.length; right += 1) {
        while (ts[right] - ts[left] > 5) left += 1;
        fastestBurstCount = Math.max(fastestBurstCount, right - left + 1);
      }
    }

    return {
      ...r,
      ppm: Number(ppm.toFixed(1)),
      deltaFromAvg: Number(deltaFromAvg.toFixed(1)),
      maxGapSec: Number(maxGapSec.toFixed(1)),
      fastestBurst5s: fastestBurstCount,
    };
  });

  // First half vs second half stamina comparison (when >= 2 rounds)
  const mid = Math.floor(totalRounds / 2);
  const firstHalf = roundsData.slice(0, Math.max(1, mid));
  const secondHalf = roundsData.slice(Math.max(1, mid));
  const firstHalfAvg = firstHalf.reduce((s, r) => s + r.punches, 0) / firstHalf.length;
  const secondHalfAvg = secondHalf.reduce((s, r) => s + r.punches, 0) / secondHalf.length;

  const staminaDeltaPct =
    firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;

  // Consistency score (100 = identical output every round)
  let consistencyScore = 100;
  if (totalRounds > 1 && avgPunchesPerRound > 0) {
    const variance =
      roundsData.reduce((s, r) => s + Math.pow(r.punches - avgPunchesPerRound, 2), 0) /
      totalRounds;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / avgPunchesPerRound; // coefficient of variation
    consistencyScore = Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
  }

  // Generate tailored Areas of Improvement & Strengths
  const insights = [];

  if (totalPunches === 0) {
    insights.push({
      type: 'warning',
      title: 'No Punches Recorded',
      detail:
        'Zero punches were captured during active rounds. Make sure microphone access is granted and test your hit sensitivity before starting.',
      drill: 'Use the Calibration meter before Round 1: clap or hit the bag once and adjust Sensitivity until the bar crosses the trigger line.',
    });
  } else {
    // 1. Stamina / Late-round drop-off
    if (totalRounds >= 3 && staminaDeltaPct <= -15) {
      insights.push({
        type: 'improvement',
        title: `Late-Round Output Drop (${Math.round(staminaDeltaPct)}%)`,
        detail: `Your pace averaged ${firstHalfAvg.toFixed(1)} punches in the early rounds but dropped to ${secondHalfAvg.toFixed(1)} in the second half (lowest in Round ${worstRound.round} with ${worstRound.punches}).`,
        drill: 'Conditioning drill: Finish your last 30 seconds of every round with non-stop 1-2s at 80% speed to build anaerobic endurance.',
      });
    } else if (totalRounds >= 3 && staminaDeltaPct >= 8) {
      insights.push({
        type: 'strength',
        title: `Strong Championship Finish (+${Math.round(staminaDeltaPct)}%)`,
        detail: `You increased your punch output in the second half (${secondHalfAvg.toFixed(1)} vs ${firstHalfAvg.toFixed(1)} early), showing solid conditioning and pacing.`,
        drill: 'Next session: Raise your baseline pace by +3–4 punches in the opening rounds while preserving your late kick.',
      });
    }

    // 2. Opening round warm-up lag
    if (totalRounds >= 3 && roundsData[0].punches < avgPunchesPerRound * 0.78) {
      insights.push({
        type: 'improvement',
        title: 'Slow Round 1 Start',
        detail: `Round 1 (${roundsData[0].punches} punches) was ${Math.round((1 - roundsData[0].punches / avgPunchesPerRound) * 100)}% below your session average (${avgPunchesPerRound.toFixed(1)}).`,
        drill: 'Warm-up drill: Do 2 minutes of brisk shadowboxing and 20 fast jabs before hitting Start so you enter Round 1 warm.',
      });
    }

    // 3. Round-to-round consistency
    if (totalRounds >= 3 && consistencyScore < 72) {
      const targetFloor = Math.max(1, Math.round(avgPunchesPerRound * 0.9));
      insights.push({
        type: 'improvement',
        title: `Inconsistent Round Pacing (${consistencyScore}% Consistency)`,
        detail: `Output swung between ${bestRound.punches} (Round ${bestRound.round}) and ${worstRound.punches} (Round ${worstRound.round}).`,
        drill: `Set a minimum floor of ${targetFloor} punches per round—use single jabs to stay active whenever you feel yourself coasting.`,
      });
    } else if (totalRounds >= 3 && consistencyScore >= 82) {
      insights.push({
        type: 'strength',
        title: `High Work-Rate Discipline (${consistencyScore}% Consistency)`,
        detail: `You stayed remarkably steady across all ${totalRounds} rounds, staying close to ${avgPunchesPerRound.toFixed(0)} punches/round.`,
        drill: 'Challenge: Add one 5-second power flurry per round on top of your steady baseline.',
      });
    }

    // 4. Overall Pace (PPM)
    if (avgPPM < 24) {
      insights.push({
        type: 'improvement',
        title: `Increase Combination Volume (${avgPPM.toFixed(1)} PPM)`,
        detail: 'Your overall punch frequency suggests mostly single shots or long pauses between exchanges.',
        drill: 'Combo drill: Commit to 3- and 4-punch chains (e.g., Jab–Cross–Hook–Cross) instead of throwing single punches.',
      });
    } else if (avgPPM >= 24 && avgPPM < 45) {
      insights.push({
        type: 'tip',
        title: `Solid Rhythm (${avgPPM.toFixed(1)} Punches/Min)`,
        detail: 'Good sustainable heavy-bag cadence with room to turn up burst speed.',
        drill: 'Defense-offense link: After every 3-punch combo, slip or pivot and immediately fire a counter double-jab.',
      });
    } else {
      insights.push({
        type: 'strength',
        title: `High-Tempo Work Rate (${avgPPM.toFixed(1)} Punches/Min)`,
        detail: 'Aggressive, high-volume output across the active rounds.',
        drill: 'Form check: Keep your non-punching hand glued to your chin and snap punches straight back so speed never compromises guard.',
      });
    }

    // 5. Idle gap detection
    const worstGapRound = enrichedRounds.reduce(
      (maxR, r) => (r.maxGapSec > maxR.maxGapSec ? r : maxR),
      enrichedRounds[0]
    );
    if (worstGapRound.maxGapSec >= 10 && worstGapRound.durationSec >= 30) {
      insights.push({
        type: 'tip',
        title: `Long Reset Gap in Round ${worstGapRound.round} (${worstGapRound.maxGapSec}s)`,
        detail: `There was a ${worstGapRound.maxGapSec}-second gap without landed punches in Round ${worstGapRound.round}.`,
        drill: 'Keep your hands busy during resets—throw light range-finder jabs and feints rather than resetting completely flat-footed.',
      });
    }
  }

  return {
    totalRounds,
    totalPunches,
    totalActiveSeconds,
    avgPunchesPerRound: Number(avgPunchesPerRound.toFixed(1)),
    avgPPM: Number(avgPPM.toFixed(1)),
    bestRound,
    worstRound,
    firstHalfAvg: Number(firstHalfAvg.toFixed(1)),
    secondHalfAvg: Number(secondHalfAvg.toFixed(1)),
    staminaDeltaPct: Number(staminaDeltaPct.toFixed(1)),
    consistencyScore,
    rounds: enrichedRounds,
    insights,
  };
}
