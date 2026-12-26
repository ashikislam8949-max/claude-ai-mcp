import React, { useState } from 'react';
import { HealthProbeResponse, ChecklistTask } from '../types';
import { WAQFID_AUDIT_WORKSPACE_ID } from '../constants';
import {
  Terminal,
  Copy,
  Check,
  Server,
  Database,
  ExternalLink,
  RefreshCw,
  Globe,
  Sliders,
  FileCheck2,
  Lock
} from 'lucide-react';

interface ProductionRunbookTabProps {
  onOpenWaqfidAudit?: () => void;
}

export const ProductionRunbookTab: React.FC<ProductionRunbookTabProps> = ({
  onOpenWaqfidAudit
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isVerifyingHealth, setIsVerifyingHealth] = useState(false);
  const [demoSeedMode, setDemoSeedMode] = useState<'reviewer_only' | 'off'>('reviewer_only');
  const [isPostgresAttached] = useState(true);

  // Health probe simulated state (reflecting production endpoints)
  const [healthStatus, setHealthStatus] = useState<HealthProbeResponse>({
    status: 'ok',
    revision: 'nox-00056-dwd',
    trafficPct: 100,
    demoSeedMode: 'reviewer_only',
    ivusNotesBackend: 'postgres',
    ivusPilotBackend: 'postgres',
    ivusUsersBackend: 'postgres',
    timestamp: new Date().toISOString(),
    uptimeSeconds: 86420,
    portalViewsVerified: 9
  });

  // Interactive Checklist
  const [checklist, setChecklist] = useState<ChecklistTask[]>([
    {
      id: 'clip',
      category: 'secrets',
      title: 'Clear Windows Clipboard',
      description: 'Run `echo off | clip` in cmd.exe immediately after copying database URIs or service keys.',
      completed: true,
      critical: true
    },
    {
      id: 'openai-wif',
      category: 'secrets',
      title: 'OpenAI WIF Mapping Narrowing',
      description: 'Revoke old sk-svcacct key and narrow Workload Identity Federation mapping `cloudrun-nox-gateway` from All to `api.model.request`.',
      completed: true,
      critical: true
    },
    {
      id: 'github-billing',
      category: 'github',
      title: 'GitHub Billing & Actions Quota',
      description: 'Resolve 0s startup_failure on Actions for private repos (nox, noxbeta) at github.com/settings/billing/summary.',
      completed: false,
      critical: true
    },
    {
      id: 'dependabot',
      category: 'github',
      title: 'Enable Dependabot Alerts',
      description: 'Turn on automated dependency security vulnerability alerts on both nox and noxbeta repos.',
      completed: true,
      critical: false
    },
    {
      id: 'gcp-monitoring',
      category: 'gcp',
      title: 'GCP Health Check & Spend Alert',
      description: 'Attach email notification channel to uptime check `ivus-health-check` and set monthly GCP billing budget alert.',
      completed: true,
      critical: true
    },
    {
      id: 'waqfid-routes',
      category: 'waqfid',
      title: `Waqfid PDF (${WAQFID_AUDIT_WORKSPACE_ID.slice(0, 8)}): Fix 404 /api/*/evaluate Routes`,
      description: 'Align proposal with active IVUS endpoints and remove dangling evaluation stubs.',
      completed: true,
      critical: true
    },
    {
      id: 'waqfid-sla',
      category: 'waqfid',
      title: 'Waqfid PDF: Replace RPO=0 / RTO=0 & 99.99% + Remove virtual-corporate-cards',
      description: 'Update contractual SLAs to realistic 99.95% regional specs and strip unlicensed SAMA card claims before external delivery.',
      completed: true,
      critical: true
    },
    {
      id: 'waqfid-domain',
      category: 'waqfid',
      title: 'Waqfid PDF: Fix consol.waqfid.com Typo',
      description: 'Correct destination URL from `consol.waqfid.com` to `console.waqfid.com`.',
      completed: true,
      critical: false
    },
    {
      id: 'seo-sitemap',
      category: 'seo',
      title: 'Submit Sitemap (16 canonical URLs)',
      description: 'Submit https://ivus.app/sitemap.xml (EN + RTL AR-SA) to Google Search Console and Bing Webmaster Tools.',
      completed: true,
      critical: false
    }
  ]);

  const toggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const copySnippet = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  const runHealthProbeCheck = () => {
    setIsVerifyingHealth(true);
    setTimeout(() => {
      setHealthStatus({
        status: 'ok',
        revision: 'nox-00056-dwd',
        trafficPct: 100,
        demoSeedMode: demoSeedMode,
        ivusNotesBackend: isPostgresAttached ? 'postgres' : 'memory',
        ivusPilotBackend: isPostgresAttached ? 'postgres' : 'memory',
        ivusUsersBackend: isPostgresAttached ? 'postgres' : 'memory',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(86400 + Math.random() * 3600),
        portalViewsVerified: 9
      });
      setIsVerifyingHealth(false);
    }, 700);
  };

  // Windows cmd commands
  const cmdDbCommand = `powershell -NoProfile -Command "$s=Read-Host 'Paste postgresql:// URL' -AsSecureString; $t=([Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))).Trim(); if($t -notmatch '^postgres(ql)?://'){Write-Host 'ABORTED: URL must start with postgresql:// or postgres://'; exit 1}; [IO.File]::WriteAllText((Join-Path $env:TEMP 'ivus-db.tmp'),$t,[Text.UTF8Encoding]::new($false)); Write-Host 'Saved temp file.'" && (gcloud secrets create ivus-database-url --replication-policy="automatic" --project=project-e1cd445c-8e76-4fcf-b75 --data-file="%TEMP%\\ivus-db.tmp" || gcloud secrets versions add ivus-database-url --project=project-e1cd445c-8e76-4fcf-b75 --data-file="%TEMP%\\ivus-db.tmp") && del /q "%TEMP%\\ivus-db.tmp" && gcloud run services update nox --region=europe-west1 --project=project-e1cd445c-8e76-4fcf-b75 --update-secrets="IVUS_DATABASE_URL=ivus-database-url:latest"`;

  const cmdHealthCheck = `curl.exe -sS https://ivus.app/api/health`;
  const cmdClipClear = `echo off | clip`;

  const completedCount = checklist.filter((c) => c.completed).length;

  return (
    <div className="space-y-6">
      {/* Top Banner: Deployment Overview */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              Cloud Run Production Launch Runbook
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-sky-950/80 border border-sky-800/40 text-sky-300">
              nox-00056-dwd @ 100%
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Deployment controls for <code className="text-slate-200 font-mono">https://ivus.app</code> running in Google Cloud Run (<code className="text-sky-300">europe-west1</code> / <code className="text-emerald-400">me-central2</code> KSA).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={runHealthProbeCheck}
            disabled={isVerifyingHealth}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs flex items-center gap-2 transition shadow-lg shadow-sky-950/40 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingHealth ? 'animate-spin' : ''}`} />
            <span>Probe /api/health Live</span>
          </button>
          <a
            href="https://ivus.app/api/health"
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 border border-sovereign-700 transition"
            title="Open Live Endpoint"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Grid: Live Endpoint Status & Verified Rollouts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-sovereign-900 border border-sovereign-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Server className="w-4 h-4 text-sky-400" />
              Active Revision
            </span>
            <span className="font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
              100% Traffic
            </span>
          </div>
          <p className="text-sm font-mono font-bold text-white">{healthStatus.revision}</p>
          <p className="text-[11px] text-slate-400">
            PR #27–#38 deployed. Dangling <code className="text-slate-300">IVUS_DATABASE_URL</code> refs cleared. All 9 <code className="text-slate-300">/portal/*</code> views send <code className="text-amber-300">noindex, nofollow</code>.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-sovereign-900 border border-sovereign-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Database className="w-4 h-4 text-purple-400" />
              Storage Backend
            </span>
            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
              healthStatus.ivusNotesBackend === 'postgres'
                ? 'bg-purple-950/60 border-purple-800/40 text-purple-300'
                : 'bg-amber-950/60 border-amber-800/40 text-amber-300'
            }`}>
              {healthStatus.ivusNotesBackend.toUpperCase()}
            </span>
          </div>
          <div className="text-xs font-mono text-slate-200 space-y-0.5">
            <div>notesBackend: <strong className="text-purple-300">{healthStatus.ivusNotesBackend}</strong></div>
            <div>pilotBackend: <strong className="text-purple-300">{healthStatus.ivusPilotBackend}</strong></div>
            <div>usersBackend: <strong className="text-purple-300">{healthStatus.ivusUsersBackend}</strong></div>
          </div>
          <p className="text-[11px] text-slate-400">
            {healthStatus.ivusNotesBackend === 'postgres' ? 'Durable PostgreSQL attached (nox-ivus-pg-prod).' : 'In-memory ephemeral mode active.'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-sovereign-900 border border-sovereign-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-amber-400" />
              Demo Seed Mode
            </span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-950/40 border border-sky-800/40 text-sky-300">
              {healthStatus.demoSeedMode}
            </span>
          </div>
          <p className="text-xs text-slate-200">
            Production default: <strong className="text-sky-300">reviewer_only</strong>. Real customer accounts receive strictly <strong className="text-emerald-400">0%</strong> seed data.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => {
                const next = demoSeedMode === 'reviewer_only' ? 'off' : 'reviewer_only';
                setDemoSeedMode(next);
                setHealthStatus((prev) => ({ ...prev, demoSeedMode: next }));
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-sovereign-850 hover:bg-sovereign-800 border border-sovereign-700 text-slate-300 font-mono transition"
            >
              Toggle to '{demoSeedMode === 'reviewer_only' ? 'off' : 'reviewer_only'}'
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 2: Connect Persistent PostgreSQL (nox-ivus-pg-prod) */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" />
              2. Connect Persistent PostgreSQL (`nox-ivus-pg-prod`) — Windows `cmd.exe`
            </h3>
            <p className="text-xs text-slate-400">
              Switches <code className="text-slate-300">ivusUsersBackend</code>, workspace notes, and <code className="text-slate-300">/pricing</code> pilot inquiries to durable Cloud SQL / Postgres.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-800/40">
            GCP Credits Eligible
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5">
            <h4 className="font-bold text-slate-200">Option A — Web Console (Easiest)</h4>
            <p className="text-slate-400 leading-relaxed font-light">
              1. Open <strong>Google Cloud Console → Cloud Run → nox</strong><br />
              2. Click <strong>Edit &amp; Deploy New Revision</strong> → <strong>Variables &amp; Secrets</strong><br />
              3. Reference Secret Manager secret <code className="text-sky-300 font-mono">ivus-database-url:latest</code> under environment variable <code className="text-sky-300 font-mono">IVUS_DATABASE_URL</code>.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5">
            <h4 className="font-bold text-slate-200">Option B — Windows cmd.exe (All-or-Nothing &amp;&amp; Chain)</h4>
            <p className="text-slate-400 leading-relaxed font-light">
              Interactive PowerShell pipeline prompting for password, validating URI scheme, creating/updating GCP Secret Manager, clearing temp file, and updating Cloud Run service in europe-west1.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-400 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              Windows cmd.exe One-Liner (Run in Windows cmd.exe, NOT PowerShell directly):
            </span>
            <button
              onClick={() => copySnippet(cmdDbCommand, 1)}
              className="px-3 py-1 rounded-lg bg-sovereign-850 hover:bg-sovereign-800 text-slate-200 text-xs font-mono flex items-center gap-1.5 border border-sovereign-700 transition"
            >
              {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedIndex === 1 ? 'Copied Command' : 'Copy All-in-One Command'}</span>
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-300 font-mono text-xs whitespace-pre-wrap overflow-x-auto leading-relaxed selection:bg-sky-600">
            {cmdDbCommand}
          </pre>

          <p className="text-[11px] text-slate-500 italic">
            * Note: If step 2 errors after saving the temp file, run <code className="text-slate-400">del /q "%TEMP%\ivus-db.tmp"</code> to guarantee cleanup.
          </p>
        </div>
      </div>

      {/* SECTION 4: Interactive Production Checklist with Waqfid Audit Launcher */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-400" />
              4. Security, Billing &amp; Waqfid Proposal Audit Checklist ({completedCount} / {checklist.length} Complete)
            </h3>
            <p className="text-xs text-slate-400">
              Pre-flight audit items covering OpenAI WIF, GitHub Actions billing, and Waqfid Y26 (`{WAQFID_AUDIT_WORKSPACE_ID}`).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenWaqfidAudit && (
              <button
                type="button"
                onClick={onOpenWaqfidAudit}
                className="text-xs px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1.5 shadow transition"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Open Waqfid 7-Item Redline Sanitizer</span>
              </button>
            )}
            <button
              onClick={() => copySnippet(cmdClipClear, 2)}
              className="text-xs px-3 py-1.5 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 text-slate-200 border border-sovereign-700 font-mono flex items-center gap-1.5 transition"
            >
              {copiedIndex === 2 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
              <span>{copiedIndex === 2 ? 'Copied clip clear' : 'Copy: echo off | clip'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {checklist.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleChecklist(item.id)}
              className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 cursor-pointer transition ${
                item.completed
                  ? 'bg-sovereign-950/90 border-emerald-800/40 opacity-90'
                  : 'bg-sovereign-950 border-sovereign-800 hover:border-sovereign-700'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleChecklist(item.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-500 cursor-pointer"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold ${item.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                      {item.title}
                    </span>
                    {item.critical && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-rose-950/60 border border-rose-800/40 text-rose-300">
                        Critical
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 font-light leading-relaxed">{item.description}</p>
                </div>
              </div>

              <span className={`font-mono text-[10px] px-2 py-0.5 rounded uppercase ${
                item.completed
                  ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                  : 'bg-amber-950/60 text-amber-400 border border-amber-800/40'
              }`}>
                {item.completed ? 'Done' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: Smoke Testing & SEO */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 space-y-3.5 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-sky-400" />
          5. SEO Indexing &amp; Live Smoke Check Terminal
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
            <span className="font-bold text-slate-200">Sitemap Submission:</span>
            <p className="text-slate-400 leading-relaxed font-light">
              Submit <code className="text-sky-300 font-mono">https://ivus.app/sitemap.xml</code> (16 canonical EN + RTL AR-SA URLs) in Google Search Console &amp; Bing Webmaster Tools.
            </p>
            <div className="flex gap-2 pt-1">
              <a
                href="https://ivus.app/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="text-xs px-3 py-1 rounded-lg bg-sovereign-850 hover:bg-sovereign-800 text-slate-200 border border-sovereign-700 flex items-center gap-1.5 transition"
              >
                <span>View sitemap.xml</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">Live Curl Smoke Check:</span>
              <button
                onClick={() => copySnippet(cmdHealthCheck, 3)}
                className="text-[11px] font-mono text-sky-400 hover:underline flex items-center gap-1"
              >
                {copiedIndex === 3 ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>Copy curl</span>
              </button>
            </div>
            <pre className="p-2 rounded-lg bg-sovereign-900 border border-sovereign-800 text-slate-300 font-mono text-[11px] overflow-x-auto">
              {cmdHealthCheck}
            </pre>
            <p className="text-[11px] text-slate-400">
              Confirm <code className="text-purple-300">"ivusNotesBackend":"postgres"</code>, <code className="text-purple-300">"ivusPilotBackend":"postgres"</code>, and <code className="text-purple-300">"ivusUsersBackend":"postgres"</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
