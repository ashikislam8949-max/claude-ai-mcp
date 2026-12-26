import React, { useState, useEffect } from 'react';
import { SOVEREIGN_PARTNERS } from '../constants';
import { AuditEvent } from '../types';
import { sha256Hex, verifyAuditChain, computeEntryHash } from '../services/cryptoService';
import { ShieldCheck, ShieldAlert, CheckCircle, RefreshCw, AlertOctagon, Plus, Lock } from 'lucide-react';

interface SovereignAuditTabProps {
  onPostureChange: (pct: number, ready: boolean) => void;
}

export const SovereignAuditTab: React.FC<SovereignAuditTabProps> = ({ onPostureChange }) => {
  // Posture switches
  const [ivusToken, setIvusToken] = useState(true);
  const [privateLink, setPrivateLink] = useState(true);
  const [cmek, setCmek] = useState(true);
  const [zdr, setZdr] = useState(true);
  const [tenantIsolation, setTenantIsolation] = useState(true);

  // Audit chain state
  const [chain, setChain] = useState<AuditEvent[]>([]);
  const [isChainValid, setIsChainValid] = useState(true);
  const [brokenEventId, setBrokenEventId] = useState<string | null>(null);
  const [headHash, setHeadHash] = useState<string>('');
  const [customAction, setCustomAction] = useState('sovereign.cmek.rotate');
  const [customDetail, setCustomDetail] = useState('Rotated KMS key PB-1456283 in me-central2 Dammam');

  // Build authentic initial audit chain
  const buildInitialChain = async () => {
    const rawEvents = [
      { id: 'aud_01', tenantId: 'ivus-gov', action: 'tenant.seed', detail: 'Provisioned ivus-gov (ksa-riyadh, 730d retention)', timestamp: '2025-01-10T08:00:00Z' },
      { id: 'aud_02', tenantId: 'ivus-gov', action: 'gateway.client.bind', detail: 'Bound NOX_PLATFORM_IVUS_TOKEN (standard, fast, reasoning)', timestamp: '2025-01-10T08:15:00Z' },
      { id: 'aud_03', tenantId: 'ivus-gov', action: 'sovereign.policy.verify', detail: 'Verified ZDR=true, CMEK=true, NCA ECC-2 & PDPL', timestamp: '2025-01-10T08:30:00Z' }
    ];

    const built: AuditEvent[] = [];
    let prev = '0'.repeat(64);

    for (const ev of rawEvents) {
      const entryHash = await computeEntryHash(prev, ev);
      built.push({ ...ev, prevHash: prev, entryHash });
      prev = entryHash;
    }

    setChain(built);
    setIsChainValid(true);
    setBrokenEventId(null);
    setHeadHash(prev);
  };

  useEffect(() => {
    buildInitialChain();
  }, []);

  // Compute Posture
  useEffect(() => {
    const checks = [
      { name: 'IVUS Platform Gateway Credential (NOX_PLATFORM_IVUS_TOKEN)', ok: ivusToken },
      { name: 'OpenAI Zero Data Retention (store: false)', ok: zdr },
      { name: 'Tamper-Evident SHA-256 Audit Chain', ok: isChainValid },
      { name: 'Government-Sovereign Tenant Isolation (ivus-gov · ksa-riyadh)', ok: tenantIsolation },
      { name: 'OpenAI Private Link Upstream Enforcement', ok: privateLink },
      { name: 'Cloud KMS / HSM Vault CMEK Binding', ok: cmek }
    ];

    const pass = checks.filter((c) => c.ok).length;
    const pct = Math.round((pass / checks.length) * 100);
    const ready = pass === checks.length;
    onPostureChange(pct, ready);
  }, [ivusToken, zdr, isChainValid, tenantIsolation, privateLink, cmek]);

  // Simulate Tamper
  const simulateTamper = async () => {
    if (chain.length < 2) return;
    const mutated = [...chain];
    // Illegitimately modify event 2 detail without changing hashes
    mutated[1] = {
      ...mutated[1],
      detail: 'TAMPERED: disabled zeroDataRetention on ivus-gov'
    };
    setChain(mutated);
    const verify = await verifyAuditChain(mutated);
    setIsChainValid(verify.valid);
    setBrokenEventId(verify.brokenAt);
  };

  // Add legitimate verified event
  const addLegitimateEvent = async () => {
    if (!isChainValid) return;
    const lastEntry = chain[chain.length - 1];
    const prev = lastEntry ? lastEntry.entryHash : '0'.repeat(64);
    const newId = `aud_0${chain.length + 1}`;
    const newEv = {
      id: newId,
      tenantId: 'ivus-gov',
      action: customAction.trim() || 'sovereign.audit.log',
      detail: customDetail.trim() || 'Automated policy check passed',
      timestamp: new Date().toISOString()
    };
    const entryHash = await computeEntryHash(prev, newEv);
    const updated = [...chain, { ...newEv, prevHash: prev, entryHash }];
    setChain(updated);
    setHeadHash(entryHash);
  };

  const checksList = [
    { name: 'IVUS Platform Gateway Credential (NOX_PLATFORM_IVUS_TOKEN)', ok: ivusToken },
    { name: 'OpenAI Zero Data Retention (store: false)', ok: zdr },
    { name: 'Tamper-Evident SHA-256 Audit Chain', ok: isChainValid },
    { name: 'Government-Sovereign Tenant Isolation (ivus-gov · ksa-riyadh)', ok: tenantIsolation },
    { name: 'OpenAI Private Link Upstream Enforcement', ok: privateLink },
    { name: 'Cloud KMS / HSM Vault CMEK Binding', ok: cmek }
  ];

  return (
    <div className="space-y-4">
      {/* 4 Multi-Cloud Sovereign Partners */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SOVEREIGN_PARTNERS.map((p) => (
          <div
            key={p.name}
            className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 space-y-1.5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-bold text-white">{p.name}</strong>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                Verified
              </span>
            </div>
            <div className="text-xs font-mono text-sky-400 truncate">{p.badge}</div>
            <div className="text-xs text-slate-300 font-medium">{p.region}</div>
            <div className="text-[11px] text-slate-400 font-light leading-snug">{p.stack}</div>
          </div>
        ))}
      </div>

      {/* Live Sovereign Readiness Simulator */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-400" />
            Live Sovereign Compliance Readiness Simulator
          </h2>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
              isChainValid && ivusToken && privateLink && cmek
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/50 text-amber-300'
            }`}
          >
            {isChainValid && ivusToken && privateLink && cmek
              ? 'government_ready (100%)'
              : 'action_required (Posture Deficit)'}
          </span>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer hover:border-sovereign-700 transition">
            <input
              type="checkbox"
              checked={ivusToken}
              onChange={(e) => setIvusToken(e.target.checked)}
              className="w-4 h-4 accent-sky-500 rounded"
            />
            <span className="font-mono text-slate-200">NOX_PLATFORM_IVUS_TOKEN</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer hover:border-sovereign-700 transition">
            <input
              type="checkbox"
              checked={privateLink}
              onChange={(e) => setPrivateLink(e.target.checked)}
              className="w-4 h-4 accent-sky-500 rounded"
            />
            <span className="font-mono text-slate-200">OPENAI_REQUIRE_PRIVATE_LINK</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer hover:border-sovereign-700 transition">
            <input
              type="checkbox"
              checked={cmek}
              onChange={(e) => setCmek(e.target.checked)}
              className="w-4 h-4 accent-sky-500 rounded"
            />
            <span className="font-mono text-slate-200">Cloud KMS / Vault CMEK</span>
          </label>
        </div>

        {/* Check items status table */}
        <div className="space-y-1.5">
          {checksList.map((c, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs"
            >
              <span className="text-slate-300 font-medium">{c.name}</span>
              <span
                className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] ${
                  c.ok
                    ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                    : 'bg-rose-950/60 text-rose-400 border border-rose-800/40'
                }`}
              >
                {c.ok ? 'PASS' : 'ACTION REQUIRED'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SHA-256 Tamper-Evident Hash Chain Panel */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Tamper-Evident SHA-256 Audit Chain
            </h2>
            <p className="text-xs text-slate-400">
              Matches <code className="font-mono text-sky-400">GET /api/platform/audit/verify</code> in sovereign production.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={simulateTamper}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-rose-700 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 transition flex items-center gap-1.5"
            >
              <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
              <span>Simulate Tamper</span>
            </button>
            <button
              type="button"
              onClick={buildInitialChain}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-sovereign-700 bg-sovereign-850 hover:bg-sovereign-800 text-slate-200 transition flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Valid Chain</span>
            </button>
          </div>
        </div>

        {/* Verification banner */}
        <div
          className={`text-xs font-medium px-4 py-2.5 rounded-xl border flex items-center gap-2 ${
            isChainValid
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-300 font-bold'
          }`}
        >
          {isChainValid ? (
            <>
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>PASS · Cryptographic SHA-256 chain verified across {chain.length} immutable events (Head: {headHash.slice(0, 16)}...)</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>ALERT · Cryptographic hash mismatch detected at event {brokenEventId}! Tampering detected and blocked.</span>
            </>
          )}
        </div>

        {/* Chain Event Nodes */}
        <div className="space-y-2">
          {chain.map((e) => {
            const isBroken = brokenEventId === e.id;
            return (
              <div
                key={e.id}
                className={`p-3 rounded-xl border text-xs space-y-1 transition ${
                  isBroken
                    ? 'bg-rose-950/20 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
                    : 'bg-sovereign-950 border-sovereign-800/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-white flex items-center gap-2">
                    <span className="text-sky-400">{e.id}</span>
                    <span className="text-slate-500">·</span>
                    <span>{e.action}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    hash: <code className="text-sky-300">{e.entryHash.slice(0, 18)}…</code>
                  </span>
                </div>
                <div className="text-slate-300 font-mono text-[11px]">{e.detail}</div>
                <div className="text-[10px] font-mono text-slate-500 flex justify-between pt-1 border-t border-sovereign-850">
                  <span>prev: {e.prevHash.slice(0, 16)}...</span>
                  <span>{e.timestamp}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Legitimate Event form */}
        <div className="pt-2 border-t border-sovereign-800 flex flex-col sm:flex-row items-center gap-2">
          <input
            type="text"
            value={customAction}
            onChange={(e) => setCustomAction(e.target.value)}
            placeholder="Action (e.g., kms.key.rotate)"
            className="w-full sm:w-1/3 text-xs px-3 py-1.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 font-mono"
          />
          <input
            type="text"
            value={customDetail}
            onChange={(e) => setCustomDetail(e.target.value)}
            placeholder="Audit event detail..."
            className="w-full sm:w-1/2 text-xs px-3 py-1.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 font-mono"
          />
          <button
            type="button"
            onClick={addLegitimateEvent}
            disabled={!isChainValid}
            className="w-full sm:w-auto px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shadow disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Append Block</span>
          </button>
        </div>
      </div>
    </div>
  );
};
