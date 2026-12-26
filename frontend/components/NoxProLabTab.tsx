import React, { useState, useEffect, useMemo } from 'react';
import { NOX_PRO_LAB_SURFACES, NOX_GATEWAY_TIERS } from '../constants';
import { NoxGatewayTier, NoxProLabSnapshot } from '../types';
import { redactSensitiveData } from '../services/redactorService';
import { runNoxGatewayInference } from '../services/geminiService';
import {
  subscribeToNoxProLabSnapshots,
  saveNoxProLabSnapshot,
  deleteNoxProLabSnapshot
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  Cpu,
  Globe,
  ShieldCheck,
  Lock,
  Terminal,
  Copy,
  Check,
  Sparkles,
  AlertOctagon,
  ExternalLink,
  Save,
  Trash2,
  Zap,
  Server,
  KeyRound
} from 'lucide-react';

interface NoxProLabTabProps {
  user: User | null;
}

export const NoxProLabTab: React.FC<NoxProLabTabProps> = ({ user }) => {
  // Custom URL / Domain validator state (validates with new URL() inside try/catch)
  const [domainInput, setDomainInput] = useState<string>('https://noxprolab.com');
  const [selectedTier, setSelectedTier] = useState<NoxGatewayTier>('standard');
  const [wifScopeLocked, setWifScopeLocked] = useState<boolean>(true);
  const [zdrEnforced, setZdrEnforced] = useState<boolean>(true);

  // Per-tenant spend cap & HTTP 402 guardrail simulator
  const [monthlySpendCapUsd, setMonthlySpendCapUsd] = useState<number>(250);
  const [currentTenantSpendUsd, setCurrentTenantSpendUsd] = useState<number>(180);

  // Gateway test bench payload
  const [gatewayPrompt, setGatewayPrompt] = useState<string>(
    'Verify Cloud Run domain mapping and WIF token posture for https://noxprolab.com and https://ivus.app. Strip accidental key sk-svcacct-legacy9876543210abcdef and Iqama: 1098765432 before upstream routing.'
  );
  const [gatewayOutput, setGatewayOutput] = useState<string | null>(null);
  const [lastHttpCode, setLastHttpCode] = useState<number>(200);
  const [isRouting, setIsRouting] = useState<boolean>(false);
  const [copiedCmdIdx, setCopiedCmdIdx] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<NoxProLabSnapshot[]>([]);

  // Subscribe to Cloud Firestore NOX Pro Lab snapshots
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToNoxProLabSnapshots(
      user.uid,
      (items) => setSnapshots(items),
      (err) => console.warn('NOX Pro Lab snapshots sync handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  // Safe URL validation per security rules
  const parsedDomainInfo = useMemo(() => {
    const trimmed = domainInput.trim();
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      const isHttps = parsed.protocol === 'https:';
      return {
        valid: Boolean(parsed.hostname && parsed.hostname.includes('.')),
        href: parsed.origin,
        hostname: parsed.hostname,
        isHttps,
        error: null as string | null
      };
    } catch {
      return {
        valid: false,
        href: 'https://noxprolab.com',
        hostname: 'noxprolab.com',
        isHttps: false,
        error: 'Enter a valid domain or HTTPS URL (e.g., https://noxprolab.com).'
      };
    }
  }, [domainInput]);

  const activeTierConfig =
    NOX_GATEWAY_TIERS.find((t) => t.tier === selectedTier) || NOX_GATEWAY_TIERS[1];

  const redactionPreview = useMemo(() => redactSensitiveData(gatewayPrompt), [gatewayPrompt]);

  const projectedSpend = currentTenantSpendUsd + activeTierConfig.costWeightUsd;
  const wouldExceedSpendCap = projectedSpend > monthlySpendCapUsd;

  const handleExecuteGatewayCall = async () => {
    setIsRouting(true);
    setGatewayOutput(null);

    // Deterministic HTTP 402 Payment Required spend-cap enforcement
    if (wouldExceedSpendCap) {
      setLastHttpCode(402);
      setGatewayOutput(
        JSON.stringify(
          {
            ok: false,
            status: 402,
            error: 'tenant_spend_cap_exceeded',
            domain: parsedDomainInfo.href,
            tier: selectedTier,
            currentSpendUsd: currentTenantSpendUsd,
            requestCostWeightUsd: activeTierConfig.costWeightUsd,
            monthlyCapUsd: monthlySpendCapUsd,
            remediation:
              'Blocked mid-execution LLM burst / PROMPTFLUX spend overrun. Raise tenant budget or switch to NOX Fast Tier.'
          },
          null,
          2
        )
      );
      setIsRouting(false);
      return;
    }

    if (!wifScopeLocked) {
      setLastHttpCode(403);
      setGatewayOutput(
        JSON.stringify(
          {
            ok: false,
            status: 403,
            error: 'wif_scope_too_broad_blocked',
            principal: 'cloudrun-nox-gateway',
            remediation:
              'Narrow Workload Identity Federation mapping from "All" to "api.model.request" before upstream dispatch.'
          },
          null,
          2
        )
      );
      setIsRouting(false);
      return;
    }

    setLastHttpCode(200);
    setCurrentTenantSpendUsd((prev) => Math.min(monthlySpendCapUsd, prev + activeTierConfig.costWeightUsd));

    const reply = await runNoxGatewayInference({
      tier: selectedTier,
      sanitizedPrompt: redactionPreview.sanitizedText,
      targetDomain: parsedDomainInfo.hostname
    });

    setGatewayOutput(reply);
    setIsRouting(false);
  };

  const handleSaveSnapshot = async () => {
    if (!user) {
      setSaveStatus('Initializing session — retry in a moment.');
      return;
    }

    const payload: Omit<NoxProLabSnapshot, 'id'> = {
      targetDomain: parsedDomainInfo.href,
      gatewayTier: selectedTier,
      wifScopeLocked,
      zdrEnforced,
      monthlySpendCapUsd,
      simulatedSpendUsd: currentTenantSpendUsd,
      httpStatusResult: lastHttpCode,
      redactedSecretsCount: redactionPreview.redactedCount,
      gatewayAdvisoryNote: gatewayOutput ? gatewayOutput.slice(0, 500) : undefined,
      createdAt: Date.now()
    };

    try {
      await saveNoxProLabSnapshot(user.uid, payload);
      setSaveStatus('NOX Pro Lab gateway snapshot synced to Cloud Firestore.');
      setTimeout(() => setSaveStatus(null), 3500);
    } catch (err) {
      console.error('Failed to save NOX snapshot:', err);
      setSaveStatus('Error saving snapshot.');
    }
  };

  const copyCmd = (cmd: string, idx: number) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmdIdx(idx);
    setTimeout(() => setCopiedCmdIdx(null), 2200);
  };

  const gcloudDomainMapCmd = `gcloud beta run domain-mappings create --service=nox --domain=${parsedDomainInfo.hostname} --region=europe-west1 --project=project-e1cd445c-8e76-4fcf-b75`;
  const curlSmokeCmd = `curl.exe -sS -I ${parsedDomainInfo.href}/api/health`;

  return (
    <div className="space-y-6">
      {/* Hero Banner: NOX Pro Lab (noxprolab.com) Architecture Hub */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              NOX Pro Lab (`https://noxprolab.com`) — Sovereign AI Gateway &amp; Domain Control Plane
            </h2>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-700/50 text-cyan-300">
              cloudrun-nox-gateway · WIF Keyless
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unified engineering control plane linking <code className="text-cyan-300 font-mono">noxprolab.com</code> (R&amp;D &amp; Multi-Tier Model Gateway), <code className="text-sky-300 font-mono">ivus.app</code> (Sovereign Governance SaaS), and Cloud Run services (<code className="text-slate-200 font-mono">nox</code> / <code className="text-slate-200 font-mono">noxbeta</code>).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {parsedDomainInfo.valid && (
            <a
              href={parsedDomainInfo.href}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Open {parsedDomainInfo.hostname}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* 4 Ecosystem Surfaces Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {NOX_PRO_LAB_SURFACES.map((surf) => (
          <div
            key={surf.id}
            className="bg-sovereign-900 border border-sovereign-800 hover:border-sovereign-700 rounded-2xl p-4 space-y-2.5 shadow-lg transition"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-cyan-300 bg-cyan-950/40 px-2.5 py-0.5 rounded border border-cyan-800/40">
                {surf.domain}
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  surf.status === 'LIVE'
                    ? 'bg-emerald-950/70 border-emerald-700/50 text-emerald-300'
                    : surf.status === 'STAGING'
                    ? 'bg-amber-950/70 border-amber-700/50 text-amber-300'
                    : 'bg-purple-950/70 border-purple-700/50 text-purple-300'
                }`}
              >
                {surf.status}
              </span>
            </div>

            <div className="text-xs font-bold text-white">{surf.role}</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1 border-t border-sovereign-800/80">
              <div className="text-slate-400">
                <strong className="text-slate-300 block">Cloud Run Target:</strong>
                <span className="font-mono text-sky-300">{surf.cloudRunService}</span>
              </div>
              <div className="text-slate-400">
                <strong className="text-slate-300 block">Region &amp; Pinning:</strong>
                <span className="font-mono">{surf.region}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 bg-sovereign-950 p-2.5 rounded-xl border border-sovereign-800 space-y-0.5">
              <div>
                <strong className="text-slate-300">TLS / Edge:</strong> {surf.tlsPosture}
              </div>
              <div>
                <strong className="text-slate-300">Auth Guard:</strong> {surf.authBoundary}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Domain Mapping & Windows cmd.exe Cutover Verifier */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              Cloud Run Custom Domain Mapping &amp; DNS Cutover Generator (`noxprolab.com`)
            </h3>
            <p className="text-xs text-slate-400">
              Validate custom domain syntax and copy ready-to-run Windows <code className="text-slate-300 font-mono">cmd.exe</code> commands for GCP project <code className="text-sky-300 font-mono">project-e1cd445c-8e76-4fcf-b75</code>.
            </p>
          </div>
          <span
            className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border ${
              parsedDomainInfo.valid && parsedDomainInfo.isHttps
                ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                : 'bg-rose-950/60 border-rose-700/50 text-rose-300'
            }`}
          >
            {parsedDomainInfo.valid && parsedDomainInfo.isHttps
              ? `VALID HTTPS ORIGIN · ${parsedDomainInfo.hostname}`
              : 'ORIGIN VALIDATION REQUIRED'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-slate-300">Target Domain / Origin URL:</label>
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="https://noxprolab.com"
              className="w-full px-3.5 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
            />
            {parsedDomainInfo.error && (
              <p className="text-[11px] text-rose-400 font-mono">{parsedDomainInfo.error}</p>
            )}
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setDomainInput('https://noxprolab.com')}
              className="flex-1 py-2 px-3 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-xs font-mono text-cyan-300 transition"
            >
              noxprolab.com
            </button>
            <button
              type="button"
              onClick={() => setDomainInput('https://ivus.app')}
              className="flex-1 py-2 px-3 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-xs font-mono text-sky-300 transition"
            >
              ivus.app
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 text-xs">
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                1. Map Domain to Cloud Run `nox`:
              </span>
              <button
                type="button"
                onClick={() => copyCmd(gcloudDomainMapCmd, 1)}
                className="text-[11px] font-mono text-cyan-400 hover:underline flex items-center gap-1"
              >
                {copiedCmdIdx === 1 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmdIdx === 1 ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-sovereign-900 border border-sovereign-800 font-mono text-[11px] text-slate-300 whitespace-pre-wrap overflow-x-auto">
              {gcloudDomainMapCmd}
            </pre>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                2. Smoke Probe TLS &amp; Health Headers:
              </span>
              <button
                type="button"
                onClick={() => copyCmd(curlSmokeCmd, 2)}
                className="text-[11px] font-mono text-cyan-400 hover:underline flex items-center gap-1"
              >
                {copiedCmdIdx === 2 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmdIdx === 2 ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-2.5 rounded-lg bg-sovereign-900 border border-sovereign-800 font-mono text-[11px] text-slate-300 whitespace-pre-wrap overflow-x-auto">
              {curlSmokeCmd}
            </pre>
          </div>
        </div>
      </div>

      {/* Live NOX Gateway Multi-Tier Router, WIF Scope Lock & HTTP 402 Spend Cap Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                NOX Gateway (`NOX_PLATFORM_IVUS_TOKEN`) Multi-Tier Inference Test Bench
              </h3>
              <p className="text-xs text-slate-400">
                Simulates `standard`, `fast`, and `reasoning` tiers with pre-flight redaction, WIF scope enforcement, and `HTTP 402` spend caps.
              </p>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded border ${
                lastHttpCode === 200
                  ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                  : 'bg-rose-950/60 border-rose-700/50 text-rose-300'
              }`}
            >
              Last Status: HTTP {lastHttpCode}
            </span>
          </div>

          {/* 3 NOX Gateway Tiers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {NOX_GATEWAY_TIERS.map((t) => {
              const active = t.tier === selectedTier;
              return (
                <button
                  key={t.tier}
                  type="button"
                  onClick={() => setSelectedTier(t.tier)}
                  className={`p-3 rounded-xl border text-left transition space-y-1 ${
                    active
                      ? 'bg-cyan-950/60 border-cyan-400 text-white shadow-md'
                      : 'bg-sovereign-950 border-sovereign-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{t.label}</span>
                    <span className="font-mono text-[10px] text-cyan-300">${t.costWeightUsd}/req</span>
                  </div>
                  <div className="text-[10px] font-mono text-emerald-400">{t.latencyTarget}</div>
                  <p className="text-[10px] text-slate-400 line-clamp-2">{t.useCase}</p>
                </button>
              );
            })}
          </div>

          {/* Input Payload */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Raw Gateway Request Payload (Auto-Sanitized In-Memory):</span>
              <span className="font-mono text-[11px] text-emerald-400">
                Pre-flight Redacted: {redactionPreview.redactedCount} secret{redactionPreview.redactedCount === 1 ? '' : 's'}
              </span>
            </div>
            <textarea
              rows={3}
              value={gatewayPrompt}
              onChange={(e) => setGatewayPrompt(e.target.value)}
              className="w-full p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-400">
              Sanitized Preview: <code className="text-slate-300">{redactionPreview.sanitizedText.slice(0, 68)}…</code>
            </span>

            <button
              type="button"
              onClick={handleExecuteGatewayCall}
              disabled={isRouting || !gatewayPrompt.trim()}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {isRouting
                  ? `Routing via NOX (${selectedTier})...`
                  : `Dispatch via NOX ${selectedTier.toUpperCase()} Tier`}
              </span>
            </button>
          </div>

          {gatewayOutput && (
            <div
              className={`p-4 rounded-xl border text-xs font-mono whitespace-pre-wrap leading-relaxed ${
                lastHttpCode === 200
                  ? 'bg-sovereign-950 border-cyan-800/50 text-slate-200'
                  : 'bg-rose-950/30 border-rose-600/60 text-rose-200'
              }`}
            >
              {gatewayOutput}
            </div>
          )}
        </div>

        {/* Right Column: WIF Scope & HTTP 402 Spend Cap Controls */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-sovereign-800 pb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                WIF &amp; Spend Guardrails
              </h3>
              <span className="text-[10px] font-mono text-slate-400">M-Trends AI Defense</span>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={wifScopeLocked}
                onChange={(e) => setWifScopeLocked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-cyan-500 rounded"
              />
              <div>
                <span className="font-mono font-bold text-white block">
                  WIF: api.model.request Only
                </span>
                <span className="text-[11px] text-slate-400">
                  Revokes static `sk-svcacct-...` keys; blocks over-scoped `All` permissions (HTTP 403 if unchecked).
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={zdrEnforced}
                onChange={(e) => setZdrEnforced(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-emerald-500 rounded"
              />
              <div>
                <span className="font-mono font-bold text-white block">
                  Zero Data Retention (`store: false`)
                </span>
                <span className="text-[11px] text-slate-400">
                  Enforces OpenAI DPA v.010126 ephemeral upstream inference.
                </span>
              </div>
            </label>

            {/* Spend Cap Sliders */}
            <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Monthly Tenant Cap:</span>
                  <span className="font-mono font-bold text-cyan-300">${monthlySpendCapUsd}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="500"
                  step="25"
                  value={monthlySpendCapUsd}
                  onChange={(e) => setMonthlySpendCapUsd(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Simulated Metered Spend:</span>
                  <span
                    className={`font-mono font-bold ${
                      wouldExceedSpendCap ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    ${currentTenantSpendUsd} (+${activeTierConfig.costWeightUsd})
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  step="10"
                  value={currentTenantSpendUsd}
                  onChange={(e) => setCurrentTenantSpendUsd(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              {wouldExceedSpendCap && (
                <div className="p-2 rounded-lg bg-rose-950/40 border border-rose-700/50 text-[11px] text-rose-300 flex items-center gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>Next call will deterministically trigger HTTP 402 Spend Cap!</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-sovereign-800 space-y-2">
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save NOX Gateway Snapshot to Cloud</span>
            </button>
            {saveStatus && (
              <p className="text-[11px] font-mono text-emerald-400 text-center">{saveStatus}</p>
            )}
          </div>
        </div>
      </div>

      {/* Saved Cloud Firestore NOX Pro Lab Snapshots */}
      {snapshots.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Cloud-Synced `noxprolab.com` Gateway Audit Snapshots ({snapshots.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Cloud Firestore</span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-cyan-300 font-mono">{snap.targetDomain}</strong>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sovereign-900 border border-sovereign-700 text-white uppercase">
                      Tier: {snap.gatewayTier}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        snap.httpStatusResult === 200
                          ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-700/50 text-rose-300'
                      }`}
                    >
                      HTTP {snap.httpStatusResult}
                    </span>
                  </div>
                  <p className="text-slate-400 font-mono text-[11px]">
                    WIF Scope Locked: {String(snap.wifScopeLocked)} · Spend: ${snap.simulatedSpendUsd}/${snap.monthlySpendCapUsd} · Redacted: {snap.redactedSecretsCount} · {new Date(snap.createdAt).toLocaleString()}
                  </p>
                </div>

                {snap.id && (
                  <button
                    type="button"
                    onClick={() => user && deleteNoxProLabSnapshot(user.uid, snap.id!)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition self-end sm:self-center"
                    title="Delete snapshot"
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
