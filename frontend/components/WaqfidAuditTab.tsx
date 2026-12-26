import React, { useState, useMemo, useEffect } from 'react';
import {
  WAQFID_AUDIT_WORKSPACE_ID,
  WAQFID_AUDIT_ITEMS,
  WAQFID_SAMPLE_RAW_DRAFT
} from '../constants';
import { WaqfidAuditItem, WaqfidAuditSignoff } from '../types';
import { reviewWaqfidProposalDraft } from '../services/geminiService';
import {
  subscribeToWaqfidSignoffs,
  saveWaqfidSignoff,
  deleteWaqfidSignoff
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  FileCheck2,
  AlertOctagon,
  CheckCircle2,
  Wand2,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  Save,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  FileWarning
} from 'lucide-react';

interface WaqfidAuditTabProps {
  user: User | null;
}

interface LinterHit {
  ruleId: string;
  label: string;
  matchedText: string;
  severity: 'BLOCKER' | 'REGULATORY' | 'CONTRACTUAL' | 'TYPO';
}

const LINTER_PATTERNS: Array<{
  ruleId: string;
  label: string;
  severity: 'BLOCKER' | 'REGULATORY' | 'CONTRACTUAL' | 'TYPO';
  regex: RegExp;
}> = [
  {
    ruleId: 'waqf-01',
    label: '404 /api/*/evaluate Route Reference',
    severity: 'BLOCKER',
    regex: /\/api\/[a-z0-9_-]+\/evaluate\b/gi
  },
  {
    ruleId: 'waqf-02',
    label: 'Unbacked RPO=0 / RTO=0 Guarantee',
    severity: 'CONTRACTUAL',
    regex: /\bR[PT]O\s*=\s*0\b/gi
  },
  {
    ruleId: 'waqf-03',
    label: 'Over-promised 99.99% Uptime SLA',
    severity: 'CONTRACTUAL',
    regex: /\b99\.99%\s*(?:uptime\s*)?SLA\b/gi
  },
  {
    ruleId: 'waqf-04',
    label: 'Regulated virtual-corporate-cards Claim (SAMA Boundary)',
    severity: 'REGULATORY',
    regex: /\bvirtual[- ]corporate[- ]cards?\b/gi
  },
  {
    ruleId: 'waqf-05',
    label: 'Hostname Typo consol.waqfid.com',
    severity: 'TYPO',
    regex: /\bconsol\.waqfid\.com\b/gi
  },
  {
    ruleId: 'waqf-06',
    label: 'Unqualified Public SaaS KSA Residency Claim',
    severity: 'REGULATORY',
    regex: /public SaaS traffic on ivus\.app runs exclusively inside Riyadh and Dammam/gi
  },
  {
    ruleId: 'waqf-07',
    label: 'Autonomous AI Replacing Human Auditors Claim',
    severity: 'REGULATORY',
    regex: /autonomous AI compliance sign-off replacing human/gi
  }
];

export const WaqfidAuditTab: React.FC<WaqfidAuditTabProps> = ({ user }) => {
  const [auditItems, setAuditItems] = useState<WaqfidAuditItem[]>(WAQFID_AUDIT_ITEMS);
  const [draftText, setDraftText] = useState<string>(WAQFID_SAMPLE_RAW_DRAFT);
  const [reviewerName, setReviewerName] = useState<string>('Star Bridge Legal & Cloud Architecture');
  const [documentVersion, setDocumentVersion] = useState<string>('waqfid-proposal-y26-v2.4-clean.pdf');
  const [aiVerdict, setAiVerdict] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState<boolean>(false);
  const [copiedClean, setCopiedClean] = useState<boolean>(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [signoffs, setSignoffs] = useState<WaqfidAuditSignoff[]>([]);

  // Subscribe to Cloud Firestore audit sign-offs
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToWaqfidSignoffs(
      user.uid,
      (items) => setSignoffs(items),
      (err) => console.warn('Waqfid signoffs sync handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  // Live deterministic linter across current draft text
  const linterHits = useMemo<LinterHit[]>(() => {
    const hits: LinterHit[] = [];
    for (const pat of LINTER_PATTERNS) {
      const matches = draftText.match(pat.regex);
      if (matches && matches.length > 0) {
        hits.push({
          ruleId: pat.ruleId,
          label: pat.label,
          matchedText: Array.from(new Set(matches)).join(', '),
          severity: pat.severity
        });
      }
    }
    return hits;
  }, [draftText]);

  const resolvedCount = auditItems.filter((i) => i.resolved).length;
  const isClearedForRelease = resolvedCount === auditItems.length && linterHits.length === 0;

  const toggleItemResolved = (id: string) => {
    setAuditItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, resolved: !item.resolved } : item))
    );
  };

  // Auto-apply all 7 sovereign redlines to the proposal draft and mark checklist items resolved
  const handleAutoSanitizeDraft = () => {
    let cleaned = draftText;
    cleaned = cleaned.replace(
      /POST \/api\/waqf\/evaluate,\s*POST \/api\/kyc\/evaluate,\s*POST \/api\/aml\/evaluate,\s*and\s*POST \/api\/risk\/evaluate/gi,
      'POST /api/ivus/controls/map, POST /api/ivus/redact, GET /api/platform/audit/verify, and GET /api/health'
    );
    cleaned = cleaned.replace(/\/api\/[a-z0-9_-]+\/evaluate\b/gi, '/api/ivus/controls/map');
    cleaned = cleaned.replace(
      /RPO=0\s+and\s+RTO=0/gi,
      'Target RPO <= 15m (Cloud SQL PITR) and Target RTO <= 60m (Multi-AZ regional failover)'
    );
    cleaned = cleaned.replace(/\bRPO\s*=\s*0\b/gi, 'Target RPO <= 15m');
    cleaned = cleaned.replace(/\bRTO\s*=\s*0\b/gi, 'Target RTO <= 60m');
    cleaned = cleaned.replace(
      /contractually backed 99\.99% SLA/gi,
      '99.95% monthly regional availability SLO (aligned with Cloud Run & Cloud SQL multi-AZ terms)'
    );
    cleaned = cleaned.replace(/\b99\.99%\s*(?:uptime\s*)?SLA\b/gi, '99.95% regional availability SLO');
    cleaned = cleaned.replace(
      /native issuance of virtual-corporate-cards for endowment managers/gi,
      'non-custodial AI governance & endowment policy compliance telemetry (zero payment card issuance or SAMA-regulated EMI activity)'
    );
    cleaned = cleaned.replace(/\bvirtual[- ]corporate[- ]cards?\b/gi, 'non-custodial spend governance telemetry');
    cleaned = cleaned.replace(/\bconsol\.waqfid\.com\b/gi, 'console.waqfid.com');
    cleaned = cleaned.replace(
      /All public SaaS traffic on ivus\.app runs exclusively inside Riyadh and Dammam data centers today\./gi,
      'Public SaaS (https://ivus.app) runs on Google Cloud europe-west1 with Zero Data Retention (store: false), while dedicated customer-isolated KSA residency (me-central2 Dammam or OCI me-riyadh-1) is deployed per SOW.'
    );
    cleaned = cleaned.replace(
      /autonomous AI compliance sign-off replacing human legal auditors/gi,
      'advisory compliance synthesis under executed OpenAI DPA v.010126 (store: false) requiring qualified human legal & Shariah auditor review (requiresHumanOversight: true)'
    );

    setDraftText(cleaned);
    setAuditItems((prev) => prev.map((item) => ({ ...item, resolved: true })));
  };

  const handleResetFixture = () => {
    setDraftText(WAQFID_SAMPLE_RAW_DRAFT);
    setAuditItems(WAQFID_AUDIT_ITEMS);
    setAiVerdict(null);
  };

  const handleRunGeminiAudit = async () => {
    setIsReviewing(true);
    const verdict = await reviewWaqfidProposalDraft(draftText);
    setAiVerdict(verdict);
    setIsReviewing(false);
  };

  const handleCopyCleanDraft = () => {
    navigator.clipboard.writeText(draftText);
    setCopiedClean(true);
    setTimeout(() => setCopiedClean(false), 2500);
  };

  const handleSaveSignoff = async () => {
    if (!user) {
      setSaveBanner('Initializing session — please retry in a moment.');
      return;
    }

    const payload: Omit<WaqfidAuditSignoff, 'id'> = {
      auditWorkspaceId: WAQFID_AUDIT_WORKSPACE_ID,
      documentVersion: documentVersion.trim() || 'waqfid-proposal-y26.pdf',
      resolvedCount,
      totalCount: auditItems.length,
      remainingFindingsCount: linterHits.length,
      readyForExternalEmail: isClearedForRelease,
      reviewerName: reviewerName.trim() || 'Authorized Reviewer',
      sanitizedExcerpt: draftText.slice(0, 600),
      aiLegalVerdict: aiVerdict || undefined,
      signedAt: Date.now()
    };

    try {
      await saveWaqfidSignoff(user.uid, payload);
      setSaveBanner('Pre-release audit certificate saved to Cloud Firestore.');
      setTimeout(() => setSaveBanner(null), 3500);
    } catch (err) {
      console.error('Error saving Waqfid signoff:', err);
      setSaveBanner('Failed to persist sign-off record.');
    }
  };

  const severityBadgeClass = (sev: WaqfidAuditItem['severity']) => {
    switch (sev) {
      case 'BLOCKER':
        return 'bg-rose-950/70 border-rose-600/50 text-rose-300';
      case 'REGULATORY':
        return 'bg-amber-950/70 border-amber-600/50 text-amber-300';
      case 'CONTRACTUAL':
        return 'bg-purple-950/70 border-purple-600/50 text-purple-300';
      case 'TYPO':
        return 'bg-sky-950/70 border-sky-600/50 text-sky-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Audit Workspace Header */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Waqfid Proposal Pre-Release Audit &amp; Redline Sanitizer (`waqfid-proposal-audit-y26`)
            </h2>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-sovereign-950 border border-sovereign-700 text-sky-300">
              Ref: {WAQFID_AUDIT_WORKSPACE_ID}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Mandatory 7-gate technical, contractual, and SAMA/SDAIA regulatory verification required before emailing the external Waqfid Y26 PDF proposal.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 ${
              isClearedForRelease
                ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                : 'bg-rose-950/70 border-rose-500/60 text-rose-300'
            }`}
          >
            {isClearedForRelease ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>PDF CLEARED FOR EMAIL (7/7)</span>
              </>
            ) : (
              <>
                <AlertOctagon className="w-4 h-4 text-rose-400" />
                <span>
                  HOLD PDF · {linterHits.length} LINT HIT{linterHits.length === 1 ? '' : 'S'} · {resolvedCount}/7 CHECKED
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Live Proposal Linter & One-Click Redline Sanitizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-sky-400" />
                Live Waqfid Proposal Text Linter &amp; Auto-Redliner
              </h3>
              <p className="text-xs text-slate-400">
                Paste proposal sections below to scan for 404 routes, RPO=0/RTO=0, 99.99% SLA, virtual cards, and `consol.waqfid.com`.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetFixture}
                className="px-3 py-1.5 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Load Unredlined Fixture</span>
              </button>
              <button
                type="button"
                onClick={handleAutoSanitizeDraft}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Apply All 7 Redlines</span>
              </button>
            </div>
          </div>

          <textarea
            rows={10}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-sky-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCopyCleanDraft}
              className="px-3.5 py-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition"
            >
              {copiedClean ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedClean ? 'Copied Proposal Text' : 'Copy Sanitized Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleRunGeminiAudit}
              disabled={isReviewing || !draftText.trim()}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {isReviewing ? 'Running Counsel Audit...' : 'AI General Counsel Audit (Gemini 2.5)'}
              </span>
            </button>
          </div>
        </div>

        {/* Right Column: Real-time Linter Diagnostics & Sign-Off */}
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-sovereign-800 pb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-amber-400" />
                Active Linter Detections
              </h3>
              <span className="text-xs font-mono text-slate-400">{linterHits.length} flagged</span>
            </div>

            {linterHits.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-600/40 text-xs text-emerald-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Zero Prohibited Claims Detected
                </div>
                <p className="text-emerald-200/80 font-light">
                  All 404 routes, RPO=0/RTO=0 claims, 99.99% SLAs, virtual corporate cards, and domain typos are clean in this excerpt.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {linterHits.map((hit) => (
                  <div
                    key={hit.ruleId}
                    className="p-3 rounded-xl bg-rose-950/25 border border-rose-800/50 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-rose-200">{hit.label}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${severityBadgeClass(hit.severity)}`}>
                        {hit.severity}
                      </span>
                    </div>
                    <code className="block text-[11px] font-mono text-rose-300 break-all">
                      Matched: {hit.matchedText}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pre-flight Release Certificate Recorder */}
          <div className="pt-3 border-t border-sovereign-800 space-y-2.5 text-xs">
            <div className="font-bold text-slate-200">Record External Release Gate Sign-Off</div>
            <input
              type="text"
              value={documentVersion}
              onChange={(e) => setDocumentVersion(e.target.value)}
              placeholder="PDF Filename / Version"
              className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 font-mono text-xs focus:outline-none focus:border-sky-500"
            />
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Approving Officer / Team"
              className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={handleSaveSignoff}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Log Audit Gate Snapshot to Cloud</span>
            </button>
            {saveBanner && (
              <p className="text-[11px] font-mono text-emerald-400 text-center">{saveBanner}</p>
            )}
          </div>
        </div>
      </div>

      {/* Gemini 2.5 General Counsel Verdict */}
      {aiVerdict && (
        <div className="bg-sovereign-900 border border-purple-700/50 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              AI General Counsel Redline Audit (`{WAQFID_AUDIT_WORKSPACE_ID}`)
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800/50 text-purple-300">
              Gemini 2.5 Flash · HITL Required
            </span>
          </div>
          <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
            {aiVerdict}
          </div>
        </div>
      )}

      {/* All 7 Waqfid Proposal Audit Cards (Before vs Approved Redline) */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              7 Mandatory Remediation Items (`waqfid-proposal-audit-y26.md`)
            </h3>
            <p className="text-xs text-slate-400">
              Click each item after verifying the redline in the final exported PDF prior to external email delivery.
            </p>
          </div>
          <span className="text-xs font-mono text-sky-300">
            Verified: {resolvedCount} / {auditItems.length}
          </span>
        </div>

        <div className="space-y-3">
          {auditItems.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleItemResolved(item.id)}
              className={`p-4 rounded-2xl border transition cursor-pointer space-y-3 ${
                item.resolved
                  ? 'bg-sovereign-950/90 border-emerald-700/50'
                  : 'bg-sovereign-950 border-sovereign-800 hover:border-sovereign-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={item.resolved}
                    onChange={() => toggleItemResolved(item.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                  <span className="font-mono text-xs font-bold text-sky-400">
                    #{item.itemNumber}
                  </span>
                  <h4 className={`text-xs sm:text-sm font-bold ${item.resolved ? 'line-through text-slate-400' : 'text-white'}`}>
                    {item.title}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${severityBadgeClass(item.severity)}`}>
                    {item.severity} · {item.category}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      item.resolved
                        ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                        : 'bg-amber-950/60 border-amber-700/50 text-amber-300'
                    }`}
                  >
                    {item.resolved ? 'VERIFIED' : 'OPEN'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-900/40 space-y-1">
                  <span className="text-[10px] font-mono uppercase font-bold text-rose-400 block">
                    Remove (Original Draft Defect)
                  </span>
                  <p className="font-mono text-slate-300 leading-relaxed">{item.originalDraftClaim}</p>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-1">
                  <span className="text-[10px] font-mono uppercase font-bold text-emerald-400 block">
                    Replace With (Approved Sovereign Redline)
                  </span>
                  <p className="font-mono text-slate-200 leading-relaxed">{item.approvedRedline}</p>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-300">Audit Rationale:</strong> {item.regulatoryRisk}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Cloud Firestore Sign-Off History */}
      {signoffs.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cloud-Synced Waqfid Proposal Audit Log ({signoffs.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Firestore Verified</span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {signoffs.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-white font-mono">{s.documentVersion}</strong>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        s.readyForExternalEmail
                          ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                          : 'bg-amber-950/60 border-amber-700/50 text-amber-300'
                      }`}
                    >
                      {s.readyForExternalEmail ? 'CLEARED FOR EMAIL' : `HOLD (${s.resolvedCount}/${s.totalCount})`}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      Workspace: {s.auditWorkspaceId.slice(0, 8)}…
                    </span>
                  </div>
                  <p className="text-slate-400">
                    Reviewer: {s.reviewerName} · Lint Hits: {s.remainingFindingsCount} · {new Date(s.signedAt).toLocaleString()}
                  </p>
                </div>

                {s.id && (
                  <button
                    type="button"
                    onClick={() => user && deleteWaqfidSignoff(user.uid, s.id!)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition self-end sm:self-center"
                    title="Delete sign-off record"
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
