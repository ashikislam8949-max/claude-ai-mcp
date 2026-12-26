import React, { useState, useMemo } from 'react';
import {
  SDAIA_OE_METRICS,
  NATIONAL_PLATFORMS,
  THREAT_SIGNALS,
  REVENUE_OFFERS
} from '../constants';
import { SdaiaOeMetric, NdmoDomain } from '../types';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import {
  Award,
  DollarSign,
  Compass,
  AlertOctagon,
  Calendar,
  Layers,
  ShieldAlert
} from 'lucide-react';

interface SdaiaReadinessTabProps {
  onLaunchTabletop?: () => void;
}

export const SdaiaReadinessTab: React.FC<SdaiaReadinessTabProps> = ({ onLaunchTabletop }) => {
  const [metrics, setMetrics] = useState<SdaiaOeMetric[]>(SDAIA_OE_METRICS);
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('ALL');
  const [activeSubTab, setActiveSubTab] = useState<'oe24' | 'threats' | 'playbook'>('oe24');

  // Handle score change
  const handleScoreChange = (metricId: string, newScore: number) => {
    setMetrics((prev) =>
      prev.map((m) => (m.id === metricId ? { ...m, score: Math.max(0, Math.min(5, newScore)) } : m))
    );
  };

  // Calculate Weighted OE Score
  const { normalizedOeScore, domainScores } = useMemo(() => {
    let weightedSum = 0;
    let weightSum = 0;

    const domainBuckets: Record<NdmoDomain, { totalScore: number; count: number; name: string }> = {
      DSI: { totalScore: 0, count: 0, name: 'Data Sharing' },
      OD: { totalScore: 0, count: 0, name: 'Open Data' },
      MCM: { totalScore: 0, count: 0, name: 'Metadata & Catalog' },
      RMD: { totalScore: 0, count: 0, name: 'Reference Data' },
      DQ: { totalScore: 0, count: 0, name: 'Data Quality' },
      DO: { totalScore: 0, count: 0, name: 'Data Operations' }
    };

    metrics.forEach((m) => {
      weightedSum += m.score * m.weight;
      weightSum += m.weight;

      domainBuckets[m.domain].totalScore += m.score;
      domainBuckets[m.domain].count += 1;
    });

    const normalized = weightSum > 0 ? (weightedSum / weightSum).toFixed(2) : '0.00';

    const domainArr = (Object.keys(domainBuckets) as NdmoDomain[]).map((key) => {
      const b = domainBuckets[key];
      const avg = b.count > 0 ? parseFloat((b.totalScore / b.count).toFixed(2)) : 0;
      return {
        domain: key,
        name: b.name,
        avgScore: avg,
        fullMark: 5
      };
    });

    return {
      normalizedOeScore: parseFloat(normalized),
      domainScores: domainArr
    };
  }, [metrics]);

  // Filtering
  const filteredMetrics = metrics.filter((m) => {
    const matchDomain = selectedDomain === 'ALL' || m.domain === selectedDomain;
    const matchPlatform = selectedPlatform === 'ALL' || m.platform === selectedPlatform;
    return matchDomain && matchPlatform;
  });

  const getTierLabel = (score: number) => {
    if (score >= 4.5) return { label: 'Leader (5)', color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800' };
    if (score >= 3.8) return { label: 'Excellent (4)', color: 'text-sky-400 bg-sky-950/60 border-sky-800' };
    if (score >= 2.8) return { label: 'Good (3)', color: 'text-purple-300 bg-purple-950/60 border-purple-800' };
    if (score >= 1.8) return { label: 'Fair (2)', color: 'text-amber-400 bg-amber-950/60 border-amber-800' };
    if (score >= 0.8) return { label: 'Low (1)', color: 'text-orange-400 bg-orange-950/60 border-orange-800' };
    return { label: 'Unacceptable (0)', color: 'text-rose-400 bg-rose-950/60 border-rose-800' };
  };

  const currentTier = getTierLabel(normalizedOeScore);

  const progressWidthClass =
    normalizedOeScore >= 4.5
      ? 'w-full'
      : normalizedOeScore >= 3.8
      ? 'w-4/5'
      : normalizedOeScore >= 2.8
      ? 'w-3/5'
      : normalizedOeScore >= 1.8
      ? 'w-2/5'
      : normalizedOeScore >= 0.8
      ? 'w-1/5'
      : 'w-2';

  return (
    <div className="space-y-6">
      {/* Sub navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-sovereign-900 border border-sovereign-800 p-2 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveSubTab('oe24')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeSubTab === 'oe24'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-sovereign-850'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>SDAIA NDI OE v5.0 (24 Metrics)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('threats')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeSubTab === 'threats'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-sovereign-850'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
            <span>M-Trends 2026 Threat Signals</span>
          </button>

          <button
            onClick={() => setActiveSubTab('playbook')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              activeSubTab === 'playbook'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-sovereign-850'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 text-amber-400" />
            <span>Commercial Revenue Playbook</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-400 px-3">
          Star Bridge Co. (CR: 7052699050) · <code className="text-sky-300">ivus.app/readiness</code>
        </span>
      </div>

      {/* SUB-TAB 1: Complete 24-Metric OE Evaluator */}
      {activeSubTab === 'oe24' && (
        <div className="space-y-6">
          {/* Executive Score Card & Radar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Overall Score Highlight */}
            <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                    Weighted OE Score
                  </span>
                  <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${currentTier.color}`}>
                    {currentTier.label}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white mt-1">Operational Excellence (OE)</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  National Data Index empirical scoring across 8 Saudi platforms.
                </p>
              </div>

              <div className="my-2 p-5 rounded-2xl bg-sovereign-950 border border-sovereign-800/80 flex items-baseline justify-center gap-3">
                <span className="text-5xl font-mono font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-300">
                  {normalizedOeScore}
                </span>
                <span className="text-sm font-mono text-slate-400 font-bold">/ 5.00 Max</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Target for Vision 2030 Leaders:</span>
                  <strong className="text-emerald-400 font-mono">≥ 4.50 (Leader)</strong>
                </div>
                <div className="w-full bg-sovereign-950 rounded-full h-2 overflow-hidden border border-sovereign-800">
                  <div
                    className={`bg-gradient-to-r from-sky-500 to-emerald-400 h-full transition-all duration-500 ${progressWidthClass}`}
                  />
                </div>
              </div>
            </div>

            {/* Radar Diagram of 6 NDMO Domains */}
            <div className="lg:col-span-2 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Compass className="w-4 h-4 text-sky-400" />
                    NDMO Domain Coverage Radar (0–5 Scale)
                  </h4>
                  <p className="text-xs text-slate-400">Current empirical index across 6 regulatory domains</p>
                </div>
                <span className="text-xs font-mono text-slate-400 bg-sovereign-850 px-2 py-0.5 rounded border border-sovereign-700">
                  24 Metrics Loaded
                </span>
              </div>

              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={domainScores} outerRadius="75%">
                    <PolarGrid stroke="#1e293b" />
                    <PolarAngleAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 5]} stroke="#475569" tick={false} />
                    <Radar
                      name="Domain Score"
                      dataKey="avgScore"
                      stroke="#38bdf8"
                      fill="#38bdf8"
                      fillOpacity={0.35}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 8 National Data Platforms Quick Reference */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                8 National Data Platforms in Scope
              </h4>
              <span className="text-[11px] font-mono text-slate-400">SDAIA Mandated Interconnects</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {NATIONAL_PLATFORMS.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedPlatform(selectedPlatform === p.id ? 'ALL' : p.id)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                    selectedPlatform === p.id
                      ? 'bg-sky-950/80 border-sky-400 text-white shadow-md'
                      : 'bg-sovereign-950 border-sovereign-800 text-slate-300 hover:border-sovereign-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="font-mono text-sky-400">{p.id}</strong>
                    <span className="text-[10px] text-slate-500">Filter</span>
                  </div>
                  <p className="font-bold text-[11px] text-white mt-1 truncate">{p.name}</p>
                  <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-sovereign-900 border border-sovereign-800 p-3 rounded-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">Domain Filter:</span>
              {['ALL', 'DSI', 'OD', 'MCM', 'RMD', 'DQ', 'DO'].map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDomain(d)}
                  className={`px-2.5 py-1 rounded-lg border font-mono text-xs transition ${
                    selectedDomain === d
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-sovereign-950 text-slate-300 border-sovereign-800 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-400">
              Showing <strong className="text-white font-mono">{filteredMetrics.length}</strong> of 24 metrics
            </span>
          </div>

          {/* 24 Metrics Interactive Table / Cards */}
          <div className="space-y-3">
            {filteredMetrics.map((m) => {
              const tier = getTierLabel(m.score);
              return (
                <div
                  key={m.id}
                  className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3 hover:border-sovereign-700 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-sovereign-800/80 pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-bold text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40">
                        {m.id}
                      </span>
                      <span className="text-xs font-mono text-slate-300 px-2 py-0.5 rounded bg-sovereign-850 border border-sovereign-750">
                        {m.domain} • {m.domainName}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-800/40 text-emerald-400">
                        {m.platform}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        Weight: <strong className="text-slate-200 font-mono">{m.weight}x</strong>
                      </span>
                      <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded border ${tier.color}`}>
                        Score: {m.score} / 5
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-white text-sm">{m.metricFocus}</p>
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                        Engineering & Evidence Action (To Reach 4–5):
                      </p>
                      <p className="text-slate-200 leading-relaxed font-light bg-sovereign-950 p-2.5 rounded-xl border border-sovereign-850">
                        {m.engineeringAction}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Slider for this metric */}
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[11px] text-slate-400 font-mono shrink-0">Adjust Score:</span>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="1"
                      value={m.score}
                      onChange={(e) => handleScoreChange(m.id, parseInt(e.target.value, 10))}
                      className="w-full h-1.5 bg-sovereign-950 rounded-lg appearance-none cursor-pointer accent-sky-500"
                    />
                    <div className="flex gap-1 shrink-0">
                      {[0, 1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          onClick={() => handleScoreChange(m.id, val)}
                          className={`w-6 h-6 rounded-lg font-mono text-[11px] font-bold transition ${
                            m.score === val
                              ? 'bg-sky-600 text-white'
                              : 'bg-sovereign-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Mandiant M-Trends 2026 Threat Signals */}
      {activeSubTab === 'threats' && (
        <div className="space-y-6">
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-bold text-white">
                  2026 Frontline Cyber Threat Signals (Mandiant M-Trends 2026 Mapping)
                </h3>
                <span className="text-xs font-mono text-rose-400 bg-rose-950/40 px-2.5 py-0.5 rounded-full border border-rose-800/40">
                  GCC / EMEA Priority
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Empirical incident metrics from frontline enterprise responses in EMEA mapped directly to IVUS sovereign engineering defenses.
              </p>
            </div>

            {onLaunchTabletop && (
              <button
                type="button"
                onClick={onLaunchTabletop}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shrink-0 shadow-lg transition"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Launch IR Tabletop Simulator</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {THREAT_SIGNALS.map((sig) => (
              <div
                key={sig.id}
                className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 space-y-3 shadow-lg flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                      {sig.vector}
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800/40 text-rose-200">
                      {sig.statFigure}
                    </span>
                  </div>

                  <div className="p-3 bg-sovereign-950 rounded-xl border border-sovereign-800/90 text-xs text-slate-300">
                    <strong className="text-slate-400 block mb-0.5">Operational Risk:</strong>
                    {sig.operationalRisk}
                  </div>
                </div>

                <div className="p-3 bg-sky-950/20 rounded-xl border border-sky-800/30 text-xs text-sky-200 mt-2">
                  <strong className="text-sky-300 block mb-0.5 font-mono">IVUS Defense Priority:</strong>
                  {sig.defensePriority}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Commercial Revenue Playbook & 4-Week Workshop */}
      {activeSubTab === 'playbook' && (
        <div className="space-y-6">
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                Productized Revenue Playbook — Converting Guidance into Cash Flow
              </h3>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-800/40">
                100% Retainer & Pilot Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Standardized advisory commercial packages for GCC enterprise buyers across government, healthcare, and financial institutions.
            </p>
          </div>

          {/* Pricing tiers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {REVENUE_OFFERS.map((off) => (
              <div
                key={off.id}
                className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">{off.duration}</span>
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-800/40">
                      Anchor Price
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white">{off.title}</h4>
                  <p className="text-xs text-slate-400">
                    <strong className="text-slate-300">Target Buyer:</strong> {off.targetBuyer}
                  </p>

                  <div className="p-3.5 bg-sovereign-950 rounded-xl border border-sovereign-800">
                    <div className="text-xl font-mono font-bold text-white">{off.anchorUsd}</div>
                    <div className="text-xs font-mono text-slate-400">{off.anchorSar}</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-sovereign-800 text-xs text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Natural Upsell:</span>
                  <strong className="text-sky-400">{off.upsell}</strong>
                </div>
              </div>
            ))}
          </div>

          {/* 4-Week Workshop Run-of-Show */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-400" />
              Standard 4-Week Workshop Run-of-Show Execution Roadmap
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sky-400 font-mono">Week 1</strong>
                  <span className="text-[10px] text-slate-500">Discovery</span>
                </div>
                <p className="font-bold text-white">Intake & Asset Inventory</p>
                <p className="text-slate-400 font-light leading-relaxed">
                  Intake interviews + full catalog inventory of national-platform interfaces (GSB, NDL, NDC, ODP, RDP, Tawakkalna) and internet-facing assets.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sky-400 font-mono">Week 2</strong>
                  <span className="text-[10px] text-slate-500">Scoring</span>
                </div>
                <p className="font-bold text-white">Baseline 0–5 OE Scoring</p>
                <p className="text-slate-400 font-light leading-relaxed">
                  Empirical scoring of all 24 OE metrics + regulatory gap check against Saudi PDPL, NCA ECC-2:2024, and ISO/IEC 27001:2022.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sky-400 font-mono">Week 3</strong>
                  <span className="text-[10px] text-slate-500">Tabletop</span>
                </div>
                <p className="font-bold text-white">Threat-Resilience Simulation</p>
                <p className="text-slate-400 font-light leading-relaxed">
                  Executive simulation focused on EMEA 51% exploit vectors, voice phishing (vishing), &lt;30s ransomware triage, and recovery backup isolation.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sky-400 font-mono">Week 4</strong>
                  <span className="text-[10px] text-slate-500">Delivery</span>
                </div>
                <p className="font-bold text-white">Executive Readout & Conversion</p>
                <p className="text-slate-400 font-light leading-relaxed">
                  Executive readout memo, 90-day prioritized remediation backlog, and conversion transition into the IVUS Paid Pilot SOW ($15,000).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
