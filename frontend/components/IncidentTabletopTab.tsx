import React, { useState, useEffect } from 'react';
import { TABLETOP_SCENARIOS } from '../constants';
import {
  TabletopScenario,
  TabletopChoice,
  TabletopDecisionRecord,
  TabletopDrillRun,
  TokenRevocationState,
  PdplNotificationState
} from '../types';
import { generateTabletopAfterActionReport } from '../services/geminiService';
import {
  subscribeToTabletopRuns,
  saveTabletopRun,
  deleteTabletopRun
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  Lock,
  Sparkles,
  RotateCcw,
  ChevronRight,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Save,
  Trash2,
  FileText,
  Copy,
  Check,
  Activity
} from 'lucide-react';

interface IncidentTabletopTabProps {
  user: User | null;
}

export const IncidentTabletopTab: React.FC<IncidentTabletopTabProps> = ({ user }) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(TABLETOP_SCENARIOS[0].id);
  const [currentStageIdx, setCurrentStageIdx] = useState<number>(0);
  const [selectedChoice, setSelectedChoice] = useState<TabletopChoice | null>(null);
  const [decisions, setDecisions] = useState<TabletopDecisionRecord[]>([]);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Live exercise telemetry metrics
  const [dwellDays, setDwellDays] = useState<number>(0);
  const [incidentHours, setIncidentHours] = useState<number>(0);
  const [resilienceScore, setResilienceScore] = useState<number>(0);
  const [tokenState, setTokenState] = useState<TokenRevocationState>('exposed');
  const [pdplState, setPdplState] = useState<PdplNotificationState>('evaluating');

  // AI After-Action Report & Firestore drill history
  const [aarText, setAarText] = useState<string | null>(null);
  const [isGeneratingAar, setIsGeneratingAar] = useState<boolean>(false);
  const [savedRuns, setSavedRuns] = useState<TabletopDrillRun[]>([]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  const scenario: TabletopScenario =
    TABLETOP_SCENARIOS.find((s) => s.id === selectedScenarioId) || TABLETOP_SCENARIOS[0];

  const currentStage = scenario.stages[currentStageIdx];

  // Subscribe to saved tabletop runs in Firestore
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToTabletopRuns(
      user.uid,
      (runs) => setSavedRuns(runs),
      (err) => console.warn('Tabletop history sync handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  const resetExercise = (newScenarioId?: string) => {
    if (newScenarioId) {
      setSelectedScenarioId(newScenarioId);
    }
    setCurrentStageIdx(0);
    setSelectedChoice(null);
    setDecisions([]);
    setIsCompleted(false);
    setDwellDays(0);
    setIncidentHours(0);
    setResilienceScore(0);
    setTokenState('exposed');
    setPdplState('evaluating');
    setAarText(null);
    setSaveMessage(null);
  };

  const handleSelectOption = (choice: TabletopChoice) => {
    if (selectedChoice) return; // Lock choice once committed for current stage

    setSelectedChoice(choice);
    const nextDwell = parseFloat((dwellDays + choice.dwellDaysAdded).toFixed(1));
    const nextHours = incidentHours + choice.incidentHoursAdded;
    const nextScore = Math.min(100, resilienceScore + choice.scoreDelta);

    setDwellDays(nextDwell);
    setIncidentHours(nextHours);
    setResilienceScore(nextScore);

    if (choice.tokenEffect) {
      setTokenState(choice.tokenEffect);
    }
    if (choice.pdplEffect) {
      // Even if user chose to notify, check if accumulated incident hours already blew past 72h
      if (choice.pdplEffect === 'notified_within_72h' && nextHours > 72) {
        setPdplState('delayed_past_72h');
      } else {
        setPdplState(choice.pdplEffect);
      }
    }

    const record: TabletopDecisionRecord = {
      stageNumber: currentStage.stageNumber,
      phaseTitle: currentStage.phaseTitle,
      choiceId: choice.id,
      choiceLabel: choice.label,
      rating: choice.rating,
      dwellDaysAdded: choice.dwellDaysAdded,
      incidentHoursAdded: choice.incidentHoursAdded,
      rationale: choice.rationale
    };

    setDecisions((prev) => [...prev, record]);
  };

  const handleAdvanceStage = () => {
    if (currentStageIdx < scenario.stages.length - 1) {
      setCurrentStageIdx((prev) => prev + 1);
      setSelectedChoice(null);
    } else {
      setIsCompleted(true);
    }
  };

  const handleGenerateAar = async () => {
    setIsGeneratingAar(true);
    const report = await generateTabletopAfterActionReport({
      scenarioTitle: scenario.title,
      totalDwellDays: dwellDays,
      totalIncidentHours: incidentHours,
      resilienceScore,
      tokenState,
      pdplState,
      decisions
    });
    setAarText(report);
    setIsGeneratingAar(false);
  };

  const handleSaveDrillRun = async () => {
    const payload: Omit<TabletopDrillRun, 'id'> = {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      totalDwellDays: dwellDays,
      totalIncidentHours: incidentHours,
      resilienceScore,
      tokenState,
      pdplState,
      decisions,
      afterActionReport: aarText || undefined,
      completedAt: Date.now()
    };

    if (!user) {
      setSaveMessage('Session initializing — drill logged in memory.');
      return;
    }

    try {
      await saveTabletopRun(user.uid, payload);
      setSaveMessage('Drill record persisted to Cloud Firestore.');
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err) {
      console.error('Failed to save tabletop run:', err);
      setSaveMessage('Error saving drill record.');
    }
  };

  const handleCopyDebrief = () => {
    const summary = `IVUS SOVEREIGN GOVERNANCE OS — M-TRENDS 2026 TABLETOP DEBRIEF
====================================================================
Scenario: ${scenario.title} (${scenario.regionContext})
Simulated Dwell Time: ${dwellDays.toFixed(1)} Days (vs. M-Trends 2026 14.0d Global Median)
PDPL Statutory Clock: T+${incidentHours}h / 72h Limit (${pdplState.toUpperCase()})
OAuth / WIF Token State: ${tokenState.toUpperCase()}
Containment Resilience Score: ${resilienceScore}/100

DECISION AUDIT TRAIL:
${decisions
  .map(
    (d) =>
      `[Stage ${d.stageNumber} · ${d.phaseTitle}] ${d.choiceLabel}\n  -> Outcome: ${d.rating.toUpperCase()} (+${d.dwellDaysAdded}d dwell, +${d.incidentHoursAdded}h clock)`
  )
  .join('\n')}

${aarText ? `\nEXECUTIVE AFTER-ACTION REPORT:\n${aarText}` : ''}`;

    navigator.clipboard.writeText(summary);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  // Dwell comparison chart data against Mandiant M-Trends 2026 benchmarks
  const dwellChartData = [
    {
      name: 'Your Simulation',
      days: dwellDays,
      color: dwellDays <= 2 ? '#10b981' : dwellDays <= 9 ? '#38bdf8' : '#f43f5e'
    },
    {
      name: 'M-Trends Internal (9d)',
      days: 9,
      color: '#6366f1'
    },
    {
      name: 'M-Trends Median (14d)',
      days: 14,
      color: '#f59e0b'
    },
    {
      name: 'External Notice (25d)',
      days: 25,
      color: '#64748b'
    }
  ];

  const getTokenBadge = () => {
    if (tokenState === 'revoked_wif_locked') {
      return {
        label: 'REVOKED · WIF LOCKED',
        cls: 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
      };
    }
    if (tokenState === 'partial_reset') {
      return {
        label: 'PARTIAL · TOKENS LIVE',
        cls: 'bg-amber-950/70 border-amber-500/50 text-amber-300'
      };
    }
    return {
      label: 'EXPOSED · OAUTH ACTIVE',
      cls: 'bg-rose-950/70 border-rose-500/50 text-rose-300'
    };
  };

  const getPdplBadge = () => {
    if (pdplState === 'notified_within_72h' && incidentHours <= 72) {
      return {
        label: `COMPLIANT · FILED AT T+${incidentHours}H`,
        cls: 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
      };
    }
    if (pdplState === 'delayed_past_72h' || incidentHours > 72) {
      return {
        label: `SLA BREACHED · T+${incidentHours}H (>72H)`,
        cls: 'bg-rose-950/70 border-rose-500/50 text-rose-300'
      };
    }
    if (pdplState === 'unreported_violation') {
      return {
        label: 'VIOLATION · UNREPORTED',
        cls: 'bg-rose-950/70 border-rose-500/50 text-rose-300'
      };
    }
    return {
      label: `TICKING · T+${incidentHours}H / 72H`,
      cls: 'bg-sky-950/70 border-sky-500/50 text-sky-300'
    };
  };

  const tokenBadge = getTokenBadge();
  const pdplBadge = getPdplBadge();

  return (
    <div className="space-y-6">
      {/* Top Scenario Header & Selector */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              <h2 className="text-base font-bold text-white tracking-tight">
                Mandiant M-Trends 2026 — Interactive Incident Response Tabletop Simulator
              </h2>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-rose-950/60 border border-rose-800/50 text-rose-300">
                {scenario.mTrendsVectorBadge}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {scenario.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => resetExercise()}
              className="px-3.5 py-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
              <span>Reset Exercise</span>
            </button>
          </div>
        </div>

        {/* Scenario Switcher Pills */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-sovereign-800">
          {TABLETOP_SCENARIOS.map((sc) => {
            const active = sc.id === scenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => resetExercise(sc.id)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 ${
                  active
                    ? 'bg-sovereign-850 border-sky-400 ring-1 ring-sky-500/30'
                    : 'bg-sovereign-950 border-sovereign-800 hover:border-sovereign-700 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{sc.title}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sovereign-900 border border-sovereign-700 text-sky-300 shrink-0">
                    {sc.regionContext}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">{sc.mTrendsVectorBadge}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Telemetry & Statutory Clock HUD */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Dwell Time */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Activity className="w-3.5 h-3.5 text-sky-400" />
              Simulated Dwell Time
            </span>
            <span className="font-mono text-[10px] text-slate-500">Median: 14.0d</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-mono font-black ${
                dwellDays <= 2
                  ? 'text-emerald-400'
                  : dwellDays <= 9
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {dwellDays.toFixed(1)}d
            </span>
            <span className="text-[11px] text-slate-400">
              {dwellDays <= 2
                ? 'Elite (<48h)'
                : dwellDays <= 9
                ? 'Beats 9d Internal'
                : 'High Exposure'}
            </span>
          </div>
        </div>

        {/* Metric 2: PDPL 72-Hour Breach Clock */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Saudi PDPL 72h Clock
            </span>
            <span className="font-mono text-[10px] text-slate-500">Art. 20 Limit</span>
          </div>
          <div>
            <span className={`inline-block text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${pdplBadge.cls}`}>
              {pdplBadge.label}
            </span>
          </div>
        </div>

        {/* Metric 3: OAuth & Service Token Posture */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Lock className="w-3.5 h-3.5 text-purple-400" />
              OAuth / WIF Token State
            </span>
            <span className="font-mono text-[10px] text-slate-500">/oauth/revoke</span>
          </div>
          <div>
            <span className={`inline-block text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${tokenBadge.cls}`}>
              {tokenBadge.label}
            </span>
          </div>
        </div>

        {/* Metric 4: Containment Score */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Containment Score
            </span>
            <span className="font-mono text-[10px] text-slate-500">Stage {decisions.length}/4</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-black text-white">{resilienceScore}</span>
            <span className="text-xs font-mono text-slate-400">/ 100 pts</span>
          </div>
        </div>
      </div>

      {/* Stage Stepper Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {scenario.stages.map((st, idx) => {
          const decisionForStage = decisions.find((d) => d.stageNumber === st.stageNumber);
          const isCurrent = !isCompleted && idx === currentStageIdx;

          return (
            <div
              key={st.stageNumber}
              className={`p-3 rounded-xl border text-xs transition ${
                isCurrent
                  ? 'bg-sky-950/50 border-sky-400 text-white shadow-md'
                  : decisionForStage
                  ? decisionForStage.rating === 'optimal'
                    ? 'bg-emerald-950/20 border-emerald-700/50 text-emerald-300'
                    : decisionForStage.rating === 'suboptimal'
                    ? 'bg-amber-950/20 border-amber-700/50 text-amber-300'
                    : 'bg-rose-950/20 border-rose-700/50 text-rose-300'
                  : 'bg-sovereign-900 border-sovereign-800 text-slate-500'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                <span>STAGE 0{st.stageNumber}</span>
                <span>{decisionForStage ? `+${decisionForStage.dwellDaysAdded}d` : st.focusPillar}</span>
              </div>
              <div className="font-bold truncate">{st.phaseTitle}</div>
            </div>
          );
        })}
      </div>

      {/* Active Stage Simulator OR Final Debrief View */}
      {!isCompleted ? (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3.5">
            <div>
              <span className="text-[11px] font-mono font-bold text-sky-400 uppercase tracking-wider">
                Stage {currentStage.stageNumber} of {scenario.stages.length} · {currentStage.focusPillar}
              </span>
              <h3 className="text-lg font-bold text-white mt-0.5">{currentStage.phaseTitle}</h3>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-lg bg-sovereign-950 border border-sovereign-800 text-slate-300">
              Incident Clock: T+{incidentHours}h
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-light">
            {currentStage.situationBrief}
          </p>

          {/* Live Telemetry IOC Feed Box */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-rose-400" />
              <span>Live Sovereign OTLP / SIEM Telemetry Intercept:</span>
            </div>
            <pre className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-sky-200 whitespace-pre-wrap overflow-x-auto leading-relaxed">
              {currentStage.telemetrySnippet}
            </pre>
          </div>

          {/* Tactical Response Choices */}
          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Select Incident Commander Action:
            </div>

            {currentStage.choices.map((choice) => {
              const isPicked = selectedChoice?.id === choice.id;
              const isDisabled = selectedChoice !== null && !isPicked;

              let borderStyle = 'bg-sovereign-950 border-sovereign-800 hover:border-sky-500/70 text-slate-200';
              if (isPicked) {
                if (choice.rating === 'optimal') {
                  borderStyle = 'bg-emerald-950/30 border-emerald-500 text-white shadow-lg';
                } else if (choice.rating === 'suboptimal') {
                  borderStyle = 'bg-amber-950/30 border-amber-500 text-white shadow-lg';
                } else {
                  borderStyle = 'bg-rose-950/30 border-rose-500 text-white shadow-lg';
                }
              } else if (isDisabled) {
                borderStyle = 'bg-sovereign-950/50 border-sovereign-800/50 text-slate-500 opacity-55 cursor-not-allowed';
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={selectedChoice !== null}
                  onClick={() => handleSelectOption(choice)}
                  className={`w-full p-4 rounded-xl border text-left transition space-y-2 ${borderStyle}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold">{choice.label}</span>
                    {selectedChoice && (
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                          choice.rating === 'optimal'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                            : choice.rating === 'suboptimal'
                            ? 'bg-amber-950 text-amber-300 border border-amber-700'
                            : 'bg-rose-950 text-rose-300 border border-rose-700'
                        }`}
                      >
                        {choice.rating.replace('_', ' ')} · +{choice.dwellDaysAdded}d dwell · +{choice.incidentHoursAdded}h
                      </span>
                    )}
                  </div>
                  <code className="block text-[11px] font-mono text-sky-400/90 bg-sovereign-900/90 px-2.5 py-1.5 rounded-lg border border-sovereign-800 overflow-x-auto">
                    $ {choice.actionCommand}
                  </code>
                </button>
              );
            })}
          </div>

          {/* Immediate Decision Outcome Evaluation */}
          {selectedChoice && (
            <div
              className={`p-4 rounded-xl border space-y-2.5 ${
                selectedChoice.rating === 'optimal'
                  ? 'bg-emerald-950/25 border-emerald-600/50'
                  : selectedChoice.rating === 'suboptimal'
                  ? 'bg-amber-950/25 border-amber-600/50'
                  : 'bg-rose-950/25 border-rose-600/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold">
                  {selectedChoice.rating === 'optimal' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : selectedChoice.rating === 'suboptimal' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                  ) : (
                    <AlertOctagon className="w-4 h-4 text-rose-400" />
                  )}
                  <span className="text-white">
                    Containment Evaluation: {selectedChoice.rating.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-300">
                  Dwell Impact: +{selectedChoice.dwellDaysAdded}d · Clock: +{selectedChoice.incidentHoursAdded}h
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{selectedChoice.rationale}</p>
              <p className="text-[11px] font-mono text-sky-300">{selectedChoice.mTrendsReference}</p>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleAdvanceStage}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
                >
                  <span>
                    {currentStageIdx < scenario.stages.length - 1
                      ? `Proceed to Stage ${currentStageIdx + 2}`
                      : 'Complete Exercise & View M-Trends Debrief'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Final Exercise Debrief & Dwell Benchmark Chart */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recharts Dwell Time Benchmark */}
            <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-400" />
                    Dwell Time vs. Mandiant M-Trends 2026 Benchmarks
                  </h3>
                  <span className="text-xs font-mono text-sky-300">Lower is Better</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Compares your simulated containment dwell ({dwellDays.toFixed(1)} days) against 2026 frontline incident medians.
                </p>
              </div>

              <div className="w-full h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dwellChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <XAxis type="number" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} unit="d" />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={135}
                      stroke="#64748b"
                      tick={{ fill: '#e2e8f0', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0c1017',
                        borderColor: '#233045',
                        borderRadius: '0.75rem',
                        color: '#f8fafc',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="days" radius={[0, 6, 6, 0]}>
                      {dwellChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Executive Regulatory & Containment Verdict Card */}
            <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-sovereign-800 pb-3">
                  <h3 className="text-sm font-bold text-white">Executive Tabletop Scorecard</h3>
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                      resilienceScore >= 85
                        ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                        : resilienceScore >= 55
                        ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                        : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                    }`}
                  >
                    Score: {resilienceScore}/100
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                    <span className="text-slate-300">EMEA Exploit Dwell Containment:</span>
                    <strong className="font-mono text-white">
                      {dwellDays.toFixed(1)} days ({dwellDays < 14 ? `${(14 - dwellDays).toFixed(1)}d faster than median` : 'Exceeded 14d median'})
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                    <span className="text-slate-300">OAuth & WIF Token Revocation:</span>
                    <strong className="font-mono text-sky-300">{tokenBadge.label}</strong>
                  </div>

                  <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                    <span className="text-slate-300">Saudi PDPL 72-Hour Trigger:</span>
                    <strong className="font-mono text-amber-300">{pdplBadge.label}</strong>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Gemini AAR, Copy, Save to Firestore */}
              <div className="space-y-2 pt-2 border-t border-sovereign-800">
                <button
                  type="button"
                  onClick={handleGenerateAar}
                  disabled={isGeneratingAar}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>
                    {isGeneratingAar
                      ? 'Synthesizing CISO After-Action Report...'
                      : 'Generate AI After-Action Report (Gemini 2.5)'}
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDebrief}
                    className="flex-1 py-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-200 text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedReport ? 'Copied Debrief' : 'Copy Debrief'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveDrillRun}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Drill to Cloud</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => resetExercise()}
                    className="px-3.5 py-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-300 text-xs font-semibold transition"
                  >
                    Re-Run
                  </button>
                </div>

                {saveMessage && (
                  <p className="text-[11px] font-mono text-emerald-400 text-center">{saveMessage}</p>
                )}
              </div>
            </div>
          </div>

          {/* AI After-Action Report Output */}
          {aarText && (
            <div className="bg-sovereign-900 border border-purple-700/50 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-purple-300 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-400" />
                  CISO After-Action Report & PDPL Regulatory Filing Draft
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/50 border border-purple-800/50 text-purple-300">
                  Gemini 2.5 Flash · HITL Advisory
                </span>
              </div>
              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs text-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
                {aarText}
              </div>
            </div>
          )}

          {/* Stage-by-Stage Decision Log */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h4 className="text-sm font-bold text-white">Stage-by-Stage Containment Decision Log</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {decisions.map((d) => (
                <div
                  key={d.stageNumber}
                  className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-sky-400">
                      Stage {d.stageNumber}: {d.phaseTitle}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded uppercase ${
                        d.rating === 'optimal'
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/50'
                          : d.rating === 'suboptimal'
                          ? 'bg-amber-950/60 text-amber-300 border border-amber-800/50'
                          : 'bg-rose-950/60 text-rose-300 border border-rose-800/50'
                      }`}
                    >
                      +{d.dwellDaysAdded}d · +{d.incidentHoursAdded}h
                    </span>
                  </div>
                  <p className="font-semibold text-white">{d.choiceLabel}</p>
                  <p className="text-slate-400 font-light leading-relaxed">{d.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Historical Cloud-Synced Tabletop Drill Runs */}
      {savedRuns.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Completed Tabletop Exercise Audit Log ({savedRuns.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Cloud Firestore Synced</span>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {savedRuns.map((run) => (
              <div
                key={run.id}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-white font-bold">{run.scenarioTitle}</strong>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-950/60 border border-sky-800/40 text-sky-300">
                      Dwell: {run.totalDwellDays.toFixed(1)}d
                    </span>
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                        run.pdplState === 'notified_within_72h' && run.totalIncidentHours <= 72
                          ? 'bg-emerald-950/60 border-emerald-800/40 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-800/40 text-rose-300'
                      }`}
                    >
                      PDPL Clock: T+{run.totalIncidentHours}h
                    </span>
                  </div>
                  <p className="text-slate-400 font-mono text-[11px]">
                    Score: {run.resilienceScore}/100 · Token State: {run.tokenState} · {new Date(run.completedAt).toLocaleString()}
                  </p>
                </div>

                {run.id && (
                  <button
                    type="button"
                    onClick={() => user && deleteTabletopRun(user.uid, run.id!)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition self-end sm:self-center"
                    title="Delete drill run"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
