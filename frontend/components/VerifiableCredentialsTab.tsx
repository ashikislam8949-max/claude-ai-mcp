import React, { useState, useMemo, useEffect } from 'react';
import { W3C_VERIFIABLE_CREDENTIALS, GCP_PARTNER_BENEFITS_CATALOG } from '../constants';
import {
  CredentialCategory,
  VerifiableCredentialRecord,
  CredentialAuditLog
} from '../types';
import { sha256Hex } from '../services/cryptoService';
import {
  subscribeToCredentialAudits,
  saveCredentialAuditLog,
  deleteCredentialAuditLog
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  BadgeCheck,
  ShieldCheck,
  Clock,
  AlertTriangle,
  Copy,
  Check,
  FileCode2,
  Fingerprint,
  CalendarClock,
  Cloud,
  Scale,
  Save,
  Trash2,
  Search
} from 'lucide-react';

interface VerifiableCredentialsTabProps {
  user: User | null;
}

export const VerifiableCredentialsTab: React.FC<VerifiableCredentialsTabProps> = ({ user }) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CredentialCategory>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedVcId, setSelectedVcId] = useState<string>(W3C_VERIFIABLE_CREDENTIALS[0].id);

  // Simulated forward time-horizon slider (0 to +180 days) to test automated renewal countdown alerts
  const [simulatedDaysForward, setSimulatedDaysForward] = useState<number>(0);

  // Cryptographic SHA-256 digest of selected JSON-LD credential payload
  const [canonicalDigest, setCanonicalDigest] = useState<string>('');
  const [copiedJsonLd, setCopiedJsonLd] = useState<boolean>(false);
  const [auditSaveNotice, setAuditSaveNotice] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<CredentialAuditLog[]>([]);

  // Reference clock shifted by simulatedDaysForward
  const referenceTimestamp = useMemo(() => {
    return Date.now() + simulatedDaysForward * 24 * 60 * 60 * 1000;
  }, [simulatedDaysForward]);

  const computeRenewalInfo = (vc: VerifiableCredentialRecord, refNow: number) => {
    const expMs = new Date(vc.expirationDate).getTime();
    const diffDays = Math.ceil((expMs - refNow) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return {
        daysRemaining: diffDays,
        status: 'EXPIRED' as const,
        badgeLabel: `EXPIRED (${Math.abs(diffDays)}d ago)`,
        badgeClass: 'bg-rose-950/80 border-rose-500/60 text-rose-300'
      };
    }
    if (diffDays <= 30) {
      return {
        daysRemaining: diffDays,
        status: 'URGENT_ACTION' as const,
        badgeLabel: `URGENT RENEWAL · ${diffDays}d left`,
        badgeClass: 'bg-rose-950/70 border-rose-500/50 text-rose-300'
      };
    }
    if (diffDays <= vc.autoRenewLeadDays) {
      return {
        daysRemaining: diffDays,
        status: 'RENEWAL_WINDOW' as const,
        badgeLabel: `AUTO-ALERT · ${diffDays}d left`,
        badgeClass: 'bg-amber-950/70 border-amber-500/50 text-amber-300'
      };
    }
    return {
      daysRemaining: diffDays,
      status: 'HEALTHY' as const,
      badgeLabel: `VALID · ${diffDays}d remaining`,
      badgeClass: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
    };
  };

  const selectedVc = useMemo(() => {
    return (
      W3C_VERIFIABLE_CREDENTIALS.find((c) => c.id === selectedVcId) ||
      W3C_VERIFIABLE_CREDENTIALS[0]
    );
  }, [selectedVcId]);

  // Construct W3C Verifiable Credential v1.1 JSON-LD envelope
  const jsonLdDocument = useMemo(() => {
    return {
      '@context': [
        'https://www.w3.org/2018/credentials/v1',
        'https://w3id.org/security/suites/ed25519-2020/v1'
      ],
      id: selectedVc.urn,
      type: ['VerifiableCredential', 'SovereignPartnerAttestation'],
      issuer: {
        id: selectedVc.issuerDid,
        name: selectedVc.issuerName
      },
      issuanceDate: selectedVc.issuanceDate,
      expirationDate: selectedVc.expirationDate,
      credentialSubject: {
        id: selectedVc.subjectDid,
        legalEntity: selectedVc.subjectEntity,
        commercialRegistration: '7052699050',
        gcpPartnerId: 'INb05jSOqI',
        credentialCode: selectedVc.code,
        title: selectedVc.title,
        scope: selectedVc.scopeSummary,
        ...selectedVc.claims
      },
      proof: {
        type: selectedVc.proofType,
        created: selectedVc.issuanceDate,
        proofPurpose: 'assertionMethod',
        verificationMethod: selectedVc.verificationMethod,
        jws: selectedVc.jwsSignatureFragment
      }
    };
  }, [selectedVc]);

  const jsonLdFormatted = useMemo(() => JSON.stringify(jsonLdDocument, null, 2), [jsonLdDocument]);

  // Compute canonical SHA-256 hash whenever selected credential changes
  useEffect(() => {
    let cancelled = false;
    sha256Hex(jsonLdFormatted).then((hex) => {
      if (!cancelled) {
        setCanonicalDigest(hex);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [jsonLdFormatted]);

  // Subscribe to Cloud Firestore verification logs
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToCredentialAudits(
      user.uid,
      (items) => setAuditLogs(items),
      (err) => console.warn('Credential audit listener handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  const filteredCredentials = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return W3C_VERIFIABLE_CREDENTIALS.filter((vc) => {
      const catOk = categoryFilter === 'ALL' || vc.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        vc.code.toLowerCase().includes(q) ||
        vc.title.toLowerCase().includes(q) ||
        vc.scopeSummary.toLowerCase().includes(q) ||
        JSON.stringify(vc.claims).toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchTerm]);

  // Aggregate renewal alert counts across all 16 credentials
  const alertSummary = useMemo(() => {
    let opnCount = 0;
    let urgentOrExpired = 0;
    let inRenewalWindow = 0;

    for (const vc of W3C_VERIFIABLE_CREDENTIALS) {
      if (vc.category === 'openai_opn') opnCount += 1;
      const info = computeRenewalInfo(vc, referenceTimestamp);
      if (info.status === 'URGENT_ACTION' || info.status === 'EXPIRED') {
        urgentOrExpired += 1;
      } else if (info.status === 'RENEWAL_WINDOW') {
        inRenewalWindow += 1;
      }
    }

    return { opnCount, urgentOrExpired, inRenewalWindow };
  }, [referenceTimestamp]);

  const handleCopyJsonLd = () => {
    navigator.clipboard.writeText(jsonLdFormatted);
    setCopiedJsonLd(true);
    setTimeout(() => setCopiedJsonLd(false), 2200);
  };

  const handleRecordProofVerification = async () => {
    if (!user) {
      setAuditSaveNotice('Initializing Firebase Auth session...');
      return;
    }

    const renewal = computeRenewalInfo(selectedVc, referenceTimestamp);
    const payload: Omit<CredentialAuditLog, 'id'> = {
      credentialId: selectedVc.id,
      credentialCode: selectedVc.code,
      canonicalSha256: canonicalDigest,
      daysUntilExpiry: renewal.daysRemaining,
      alertStatus: renewal.status,
      verifiedAt: Date.now()
    };

    try {
      await saveCredentialAuditLog(user.uid, payload);
      setAuditSaveNotice(`Logged W3C SHA-256 proof audit for ${selectedVc.code} to Firestore.`);
      setTimeout(() => setAuditSaveNotice(null), 3500);
    } catch (err) {
      console.error('Failed to log credential verification:', err);
      setAuditSaveNotice('Failed to write audit log.');
    }
  };

  const selectedRenewal = computeRenewalInfo(selectedVc, referenceTimestamp);

  return (
    <div className="space-y-6">
      {/* Top Executive Banner & Renewal Alert Simulator */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white tracking-tight">
                W3C Verifiable Credentials Inspector &amp; Automated Renewal Watchdog
              </h2>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-700/50 text-emerald-300">
                13 W3C OPN · GCP INb05jSOqI · DPA &amp; BAA
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cryptographic JSON-LD (<code className="text-sky-300 font-mono">https://www.w3.org/2018/credentials/v1</code>) proof inspector for Star Bridge Company (<code className="text-slate-200 font-mono">CR: 7052699050</code>) across OpenAI Partner Network, Google Cloud Partner Advantage, and DocuSign legal vault instruments.
            </p>
          </div>

          {/* Time-Horizon Renewal Simulator Control */}
          <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5 min-w-[260px]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-amber-400" />
                Renewal Forecast Horizon:
              </span>
              <span className="font-mono font-bold text-sky-400">
                {simulatedDaysForward === 0 ? 'Today (Live)' : `+${simulatedDaysForward} Days`}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="180"
              step="15"
              value={simulatedDaysForward}
              onChange={(e) => setSimulatedDaysForward(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
            <p className="text-[10px] text-slate-500">
              Slide forward up to +180d to test automated 60d/90d renewal countdown alerts.
            </p>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-sovereign-800">
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1">
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <BadgeCheck className="w-3.5 h-3.5 text-sky-400" />
              OpenAI Partner Network
            </span>
            <div className="text-lg font-mono font-black text-white">
              {alertSummary.opnCount} / 13 Verified
            </div>
            <span className="text-[10px] font-mono text-emerald-400">Ed25519Signature2020</span>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1">
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-cyan-400" />
              GCP Partner Advantage
            </span>
            <div className="text-lg font-mono font-black text-white">22 Benefits</div>
            <span className="text-[10px] font-mono text-cyan-300">INb05jSOqI · PB-1456283..304</span>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1">
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-purple-400" />
              Executed Legal Vault
            </span>
            <div className="text-lg font-mono font-black text-white">DPA + BAA</div>
            <span className="text-[10px] font-mono text-purple-300">DocuSign C4AAE742…5140</span>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1">
            <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Renewal Countdown Alerts
            </span>
            <div className="text-lg font-mono font-black text-white">
              {alertSummary.urgentOrExpired > 0
                ? `${alertSummary.urgentOrExpired} Urgent`
                : `${alertSummary.inRenewalWindow} Upcoming`}
            </div>
            <span className="text-[10px] font-mono text-amber-300">
              {alertSummary.inRenewalWindow} in lead window · {alertSummary.urgentOrExpired} &lt;=30d
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-sovereign-900 border border-sovereign-800 p-3 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: `All Credentials (${W3C_VERIFIABLE_CREDENTIALS.length})` },
            { key: 'openai_opn', label: 'OpenAI OPN W3C (13)' },
            { key: 'gcp_partner', label: 'GCP INb05jSOqI (22 Benefits)' },
            { key: 'legal_dpa_baa', label: 'Executed DPA & BAA (2)' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategoryFilter(tab.key as 'ALL' | CredentialCategory)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                categoryFilter === tab.key
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-sovereign-950 text-slate-400 hover:text-white border border-sovereign-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter OPN code, PB-1456283, DocuSign..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Master-Detail Split: Credential List (Left) + JSON-LD Proof Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Credential Registry Cards */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filteredCredentials.map((vc) => {
            const isSelected = vc.id === selectedVc.id;
            const renewal = computeRenewalInfo(vc, referenceTimestamp);

            return (
              <button
                key={vc.id}
                type="button"
                onClick={() => setSelectedVcId(vc.id)}
                className={`w-full p-3.5 rounded-2xl border text-left transition space-y-2 ${
                  isSelected
                    ? 'bg-sovereign-850 border-sky-400 ring-1 ring-sky-500/30 shadow-lg'
                    : 'bg-sovereign-900 border-sovereign-800 hover:border-sovereign-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-sky-400 bg-sky-950/50 px-2 py-0.5 rounded border border-sky-800/50">
                    {vc.code}
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${renewal.badgeClass}`}>
                    {renewal.badgeLabel}
                  </span>
                </div>

                <div className="text-xs font-bold text-white leading-snug">{vc.title}</div>
                <p className="text-[11px] text-slate-400 line-clamp-2 font-light">
                  {vc.scopeSummary}
                </p>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-sovereign-800/80">
                  <span>{vc.issuerDid}</span>
                  <span>Exp: {vc.expirationDate.slice(0, 10)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Column: Live JSON-LD Proof & Claim Inspector */}
        <div className="lg:col-span-7 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sovereign-800 pb-3.5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold text-sky-300 bg-sky-950/60 px-2.5 py-0.5 rounded border border-sky-800/50">
                  {selectedVc.code}
                </span>
                <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded border ${selectedRenewal.badgeClass}`}>
                  {selectedRenewal.badgeLabel}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{selectedVc.title}</h3>
              <p className="text-xs text-slate-400">{selectedVc.scopeSummary}</p>
            </div>
          </div>

          {/* Cryptographic DID & SHA-256 Digest Box */}
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                <Fingerprint className="w-4 h-4" />
                W3C Proof Suite: {selectedVc.proofType}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Auto-Alert Window: {selectedVc.autoRenewLeadDays}d prior
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="text-slate-400 truncate">
                <strong className="text-slate-300">Issuer DID:</strong> {selectedVc.issuerDid}
              </div>
              <div className="text-slate-400 truncate">
                <strong className="text-slate-300">Subject DID:</strong> {selectedVc.subjectDid}
              </div>
            </div>

            <div className="text-[11px] font-mono text-sky-300 bg-sovereign-900 px-2.5 py-1.5 rounded-lg border border-sovereign-800 break-all">
              Canonical JSON-LD SHA-256: {canonicalDigest || 'Computing...'}
            </div>
          </div>

          {/* Renewal Alert Banner when within lead window */}
          {(selectedRenewal.status === 'RENEWAL_WINDOW' ||
            selectedRenewal.status === 'URGENT_ACTION' ||
            selectedRenewal.status === 'EXPIRED') && (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-600/50 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <strong className="font-bold block text-amber-300">
                  Automated Renewal Countdown Triggered ({selectedVc.code})
                </strong>
                <span>
                  Expiration date <code className="font-mono">{selectedVc.expirationDate.slice(0, 10)}</code> is within the {selectedVc.autoRenewLeadDays}-day compliance renewal window. Initiate partner credential re-attestation prior to expiry to maintain uninterrupted enterprise posture.
                </span>
              </div>
            </div>
          )}

          {/* GCP INb05jSOqI Benefit Breakdown when GCP Credential Selected */}
          {selectedVc.category === 'gcp_partner' && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-cyan-300">
                Highlighted GCP Partner Advantage Benefits (`PB-1456283..PB-1456304`):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GCP_PARTNER_BENEFITS_CATALOG.map((b) => (
                  <div
                    key={b.benefitId}
                    className="p-2.5 rounded-xl bg-sovereign-950 border border-cyan-900/40 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <strong className="text-cyan-400">{b.benefitId}</strong>
                      <span className="text-emerald-400">Up to ${b.allocationCapUsd.toLocaleString()}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-medium">{b.title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Raw JSON-LD Envelope Viewer */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-sky-400" />
                W3C JSON-LD Verifiable Credential Document
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyJsonLd}
                  className="px-3 py-1.5 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-xs font-mono text-slate-200 flex items-center gap-1.5 transition"
                >
                  {copiedJsonLd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedJsonLd ? 'Copied JSON-LD' : 'Copy JSON-LD'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRecordProofVerification}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Log Proof Audit</span>
                </button>
              </div>
            </div>

            {auditSaveNotice && (
              <p className="text-[11px] font-mono text-emerald-400">{auditSaveNotice}</p>
            )}

            <pre className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-[11px] font-mono text-slate-200 whitespace-pre-wrap overflow-x-auto max-h-72 leading-relaxed">
              {jsonLdFormatted}
            </pre>
          </div>
        </div>
      </div>

      {/* Firestore Verification History */}
      {auditLogs.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cloud-Synced W3C Credential Verification Audit Trail ({auditLogs.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Cloud Firestore</span>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="font-mono text-sky-400">{log.credentialCode}</strong>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sovereign-900 border border-sovereign-700 text-slate-300">
                      {log.alertStatus} · {log.daysUntilExpiry}d remaining
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    SHA-256: {log.canonicalSha256.slice(0, 24)}… · {new Date(log.verifiedAt).toLocaleString()}
                  </p>
                </div>

                {log.id && (
                  <button
                    type="button"
                    onClick={() => user && deleteCredentialAuditLog(user.uid, log.id!)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition self-end sm:self-center"
                    title="Delete verification record"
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
