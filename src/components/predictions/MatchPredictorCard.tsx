'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { Match, Player } from '@/types';
import {
  predictLiveMatchTelemetry,
  predictPreMatchInsight,
  type LiveTelemetryPrediction,
  type PreMatchInsight,
} from '@/lib/scorePredictor';

interface MatchPredictorCardProps {
  match: Match;
  allMatches?: Match[];
  weather?: {
    temperature?: number;
    humidity?: number;
    description?: string;
    aiPrediction?: { dewFactor?: number };
  } | null;
  team1Players?: Player[];
  team2Players?: Player[];
  liveState?: {
    currentInnings: '1' | '2';
    battingTeamKey: 'team1' | 'team2';
    innings1Runs: number;
    innings1Wickets: number;
    innings1LegalBalls: number;
    innings2Runs: number;
    innings2Wickets: number;
    innings2LegalBalls: number;
    maxOvers?: number;
    lastSixRuns?: number;
  } | null;
  actualToss?: {
    winner?: string;
    decision?: string;
  } | null;
  variant?: 'full' | 'live' | 'compact';
  matchCenterHref?: string;
}

export default function MatchPredictorCard({
  match,
  allMatches = [],
  weather = null,
  team1Players,
  team2Players,
  liveState = null,
  actualToss = null,
  variant = 'full',
  matchCenterHref,
}: MatchPredictorCardProps) {
  const preMatch: PreMatchInsight = useMemo(
    () =>
      predictPreMatchInsight({
        match,
        allMatches,
        weather,
        team1Players,
        team2Players,
      }),
    [match, allMatches, weather, team1Players, team2Players]
  );

  const liveTelemetry: LiveTelemetryPrediction | null = useMemo(() => {
    if (!liveState) return null;
    const totalBalls = liveState.innings1LegalBalls + liveState.innings2LegalBalls;
    if (totalBalls === 0 && match.status !== 'live') return null;
    return predictLiveMatchTelemetry({
      match,
      preMatch,
      ...liveState,
    });
  }, [match, preMatch, liveState]);

  const team1Short = match.team1?.shortName || 'T1';
  const team2Short = match.team2?.shortName || 'T2';
  const team1Color = match.team1?.colors?.primary || '#22d3ee';
  const team2Color = match.team2?.colors?.primary || '#a855f7';

  const winProbTeam1 = liveTelemetry ? liveTelemetry.team1WinProbPct : preMatch.winProbability.team1Pct;
  const winProbTeam2 = liveTelemetry ? liveTelemetry.team2WinProbPct : preMatch.winProbability.team2Pct;

  const { tossPrediction, venueProfile, parFirstInnings, parRange, team1Scenario, team2Scenario } =
    preMatch;

  // Compact variant (used in Team Overview / Hero preview)
  if (variant === 'compact') {
    const decisionText =
      tossPrediction.recommendedDecision === 'bowl'
        ? `Bowl 1st (${tossPrediction.bowlFirstPct}%)`
        : `Bat 1st (${tossPrediction.batFirstPct}%)`;

    return (
      <div className="rounded-2xl border border-indigo-400/25 bg-slate-900/80 backdrop-blur-md p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-black uppercase tracking-wider text-amber-200">
              AI Score &amp; Toss Forecast
            </span>
          </div>
          {matchCenterHref && (
            <Link
              href={matchCenterHref}
              className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              Full Breakdown →
            </Link>
          )}
        </div>

        {/* Win Prob Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-white">
              {team1Short} {winProbTeam1}%
            </span>
            <span className="text-[10px] font-medium text-slate-400">Win Probability</span>
            <span className="text-white">
              {winProbTeam2}% {team2Short}
            </span>
          </div>
          <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-800">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${winProbTeam1}%`, backgroundColor: team1Color }}
            />
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${winProbTeam2}%`, backgroundColor: team2Color }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Projected 1st Inns</p>
            <p className="text-sm font-black text-white mt-0.5 tabular-nums">{parRange}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Likely Toss Call</p>
            <p className="text-sm font-black text-cyan-200 mt-0.5">{decisionText}</p>
          </div>
        </div>
      </div>
    );
  }

  // Live variant (used in /live-score Overview & Header Strip)
  if (variant === 'live' && liveTelemetry) {
    return (
      <div className="rounded-3xl p-5 md:p-6 bg-black/30 backdrop-blur-xl border border-white/12 shadow-[0_18px_55px_rgba(0,0,0,0.35)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-300" />
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white/80">
              Live Win Probability &amp; Score Projection
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                liveTelemetry.momentumLabel === 'Surging'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : liveTelemetry.momentumLabel === 'Ahead of Par'
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : liveTelemetry.momentumLabel === 'Under Pressure'
                      ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                      : 'bg-white/10 text-slate-200 border-white/15'
              }`}
            >
              {liveTelemetry.momentumLabel}
            </span>
            {liveTelemetry.chaseDifficulty && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-200 border border-amber-400/30">
                {liveTelemetry.chaseDifficulty}
              </span>
            )}
          </div>
        </div>

        {/* Win Probability Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm font-black">
            <span className="flex items-center gap-2 text-white">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team1Color }} />
              {team1Short} {winProbTeam1}%
            </span>
            <span className="text-[11px] font-semibold text-white/60">
              {liveTelemetry.currentInnings === '2' ? 'Live Chase Model' : 'WASP Resource Model'}
            </span>
            <span className="flex items-center gap-2 text-white">
              {winProbTeam2}% {team2Short}
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team2Color }} />
            </span>
          </div>
          <div className="h-3 w-full rounded-full overflow-hidden flex bg-white/10 border border-white/10">
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{ width: `${winProbTeam1}%`, backgroundColor: team1Color }}
            />
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{ width: `${winProbTeam2}%`, backgroundColor: team2Color }}
            />
          </div>
        </div>

        {/* Live Projected Score Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/5 border border-cyan-400/25 p-3">
            <p className="text-[11px] text-cyan-200/80 font-semibold">
              {liveTelemetry.currentInnings === '1' ? 'Projected Total' : 'Projected Finish'}
            </p>
            <p className="text-2xl font-black text-white tabular-nums mt-0.5">
              {liveTelemetry.projectedScore}
            </p>
            <p className="text-[11px] text-white/60">
              Range {liveTelemetry.projectedLow}–{liveTelemetry.projectedHigh}
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-[11px] text-white/60 font-semibold">At Current RR</p>
            <p className="text-xl font-black text-white tabular-nums mt-0.5">
              {liveTelemetry.atCurrentRR}
            </p>
            <p className="text-[11px] text-white/50">Linear pace</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-[11px] text-white/60 font-semibold">
              {liveTelemetry.currentInnings === '1' ? 'Venue Par' : 'Chase Target'}
            </p>
            <p className="text-xl font-black text-amber-200 tabular-nums mt-0.5">
              {liveTelemetry.currentInnings === '1' ? parFirstInnings : liveTelemetry.atParRR}
            </p>
            <p className="text-[11px] text-white/50">{venueProfile.pitchStyle}</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-[11px] text-white/60 font-semibold">Death Surge Est.</p>
            <p className="text-xl font-black text-emerald-300 tabular-nums mt-0.5">
              {liveTelemetry.withDeathSurge}
            </p>
            <p className="text-[11px] text-white/50">If wickets preserved</p>
          </div>
        </div>

        <p className="text-xs text-white/70">{liveTelemetry.statusNote}</p>
      </div>
    );
  }

  // Full variant (Match Center + /predictions + Pre-Toss Waiting Room)
  const hasActualToss = Boolean(actualToss?.winner && actualToss?.decision);
  const actualDecisionLower = String(actualToss?.decision || '').toLowerCase();

  return (
    <div className="rounded-3xl border border-white/15 bg-gradient-to-br from-slate-900/90 via-indigo-950/40 to-slate-900/90 p-6 md:p-8 backdrop-blur-xl shadow-2xl space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Match &amp; Toss Intelligence</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
            Score Projection &amp; Toss Predictor
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-semibold">
            <Compass className="w-3.5 h-3.5 text-cyan-300" />
            {venueProfile.pitchStyle}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold ${
              tossPrediction.dewRisk === 'High'
                ? 'bg-sky-500/15 border-sky-400/30 text-sky-200'
                : tossPrediction.dewRisk === 'Moderate'
                  ? 'bg-amber-500/10 border-amber-400/25 text-amber-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            {tossPrediction.isDayMatch ? (
              <CloudRain className="w-3.5 h-3.5" />
            ) : (
              <Droplets className="w-3.5 h-3.5" />
            )}
            {tossPrediction.isDayMatch ? 'Day Game (Low Dew)' : `${tossPrediction.dewRisk} Dew Risk`}
          </span>
        </div>
      </div>

      {/* Win Probability Strip */}
      <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-2">
        <div className="flex items-center justify-between text-sm font-black">
          <span className="flex items-center gap-2 text-white">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team1Color }} />
            {team1Short} {winProbTeam1}%
          </span>
          <span className="text-[11px] font-semibold text-slate-400">
            {liveTelemetry ? 'Live Win Probability' : preMatch.winProbability.basisLabel}
          </span>
          <span className="flex items-center gap-2 text-white">
            {winProbTeam2}% {team2Short}
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team2Color }} />
          </span>
        </div>
        <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-800">
          <div
            className="h-full transition-all duration-700"
            style={{ width: `${winProbTeam1}%`, backgroundColor: team1Color }}
          />
          <div
            className="h-full transition-all duration-700"
            style={{ width: `${winProbTeam2}%`, backgroundColor: team2Color }}
          />
        </div>
      </div>

      {/* Main 2 Columns: Toss Prediction + Score Prediction */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Toss Decision Predictor */}
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-cyan-300" />
              <h3 className="text-base font-black text-white">Toss Decision Forecast</h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                tossPrediction.confidence === 'High'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  : 'bg-amber-500/15 text-amber-200 border-amber-400/30'
              }`}
            >
              {tossPrediction.confidence} Confidence
            </span>
          </div>

          <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-cyan-300">Bowl First · {tossPrediction.bowlFirstPct}%</span>
              <span className="text-amber-300">Bat First · {tossPrediction.batFirstPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-500"
                style={{ width: `${tossPrediction.bowlFirstPct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-orange-500"
                style={{ width: `${tossPrediction.batFirstPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="font-bold text-white">
                Predicted Call:{' '}
                <span className="text-cyan-300 uppercase">
                  {tossPrediction.recommendedDecision === 'bowl' ? 'Bowl First (Chase)' : 'Bat First (Defend)'}
                </span>
              </span>
              <span className="text-emerald-300 font-semibold">
                {tossPrediction.chasingWinEdgePct >= 0
                  ? `+${tossPrediction.chasingWinEdgePct}% Chasing Edge`
                  : `+${Math.abs(tossPrediction.chasingWinEdgePct)}% Defending Edge`}
              </span>
            </div>
          </div>

          {hasActualToss && (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100">
              <span className="font-bold text-emerald-300">Actual Toss:</span>{' '}
              {actualToss?.winner} chose to <span className="font-bold">{actualToss?.decision}</span>{' '}
              ({actualDecisionLower.includes(tossPrediction.recommendedDecision) ? 'matches AI model' : 'contrarian call vs venue trend'}).
            </div>
          )}

          <ul className="space-y-1.5 text-xs text-slate-300">
            {tossPrediction.reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Score Predictor */}
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-300" />
              <h3 className="text-base font-black text-white">
                {liveTelemetry ? 'Live Projected Final Score' : 'Predicted 1st Innings Score'}
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-slate-200 border border-white/15">
              {match.league === 'wpl' ? 'WPL Venue Model' : 'Impact Era (2023+)'}
            </span>
          </div>

          {liveTelemetry ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-black/30 border border-cyan-400/25 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400 uppercase font-semibold">
                    {liveTelemetry.battingTeamShort} Projected Total
                  </p>
                  <p className="text-3xl font-black text-white tabular-nums mt-0.5">
                    {liveTelemetry.projectedScore}
                  </p>
                  <p className="text-xs text-cyan-200 mt-0.5">
                    Expected band: {liveTelemetry.projectedLow} – {liveTelemetry.projectedHigh}
                  </p>
                </div>
                <div className="text-right space-y-1 text-xs">
                  <div className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                    At Curr RR: <strong className="text-white">{liveTelemetry.atCurrentRR}</strong>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/25 text-emerald-200">
                    Death Surge: <strong>{liveTelemetry.withDeathSurge}</strong>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-300">{liveTelemetry.statusNote}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-black/30 border border-amber-400/25 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] text-amber-200/80 uppercase font-bold">Venue Par Range</p>
                  <p className="text-3xl font-black text-white tabular-nums mt-0.5">{parRange}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Mid-point: {parFirstInnings} runs (20 ov)</p>
                </div>
                <div className="text-right text-xs space-y-1">
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    PP (1–6): <strong>~{venueProfile.powerplayAvg}</strong>
                  </div>
                  <div className="block px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                    Death (16–20): <strong>~{venueProfile.deathAvg}</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[team1Scenario, team2Scenario].map((scen) => (
                  <div key={scen.teamShortName} className="rounded-xl bg-black/25 border border-white/10 p-3 space-y-1">
                    <p className="text-slate-400 font-semibold">If {scen.teamShortName} bat 1st</p>
                    <p className="text-lg font-black text-white tabular-nums">
                      {scen.low} – {scen.high}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      PP {scen.ppRange} · Death {scen.deathRange}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
