import React, { useState } from 'react';
import { WORKLOAD_PRESETS } from '../constants';
import { ComplianceControl, SpecialistId } from '../types';
import { generateGapAnalysis } from '../services/geminiService';
import { Route, Sparkles, FileText } from 'lucide-react';

export const ControlMapperTab: React.FC = () => {
  const [workloadInput, setWorkloadInput] = useState(WORKLOAD_PRESETS.piv);
  const [routedRole, setRoutedRole] = useState<SpecialistId>('cyber_isms');
  const [controls, setControls] = useState<ComplianceControl[]>([]);
  const [gapAnalysis, setGapAnalysis] = useState<string | null>(null);
  const [loadingGap, setLoadingGap] = useState(false);

  const applyPreset = (key: string) => {
    const text = WORKLOAD_PRESETS[key];
    setWorkloadInput(text);
    performMapping(text);
  };

  const performMapping = (workloadText: string) => {
    const w = workloadText.trim();
    const lower = w.toLowerCase();
    let role: SpecialistId = 'orchestrator';

    if (/\b(hipaa|fhir|hospital|clinical|patient|health|phi)\b/.test(lower)) {
      role = 'hipaa_clinical';
    } else if (/\b(sdaia|ndi|pdpl|nca|sama|zatca|ministry|government|sovereign|riyadh|dammam|ksa)\b/.test(lower)) {
      role = 'gov_regulatory';
    } else if (/\b(fips|201|piv|hspd|icam|aal3|fasc-n|chuid|iso|27001|siem|otlp|mitre|csa|ccm|cyber)\b/.test(lower)) {
      role = 'cyber_isms';
    } else if (/\b(gcp|aws|oracle|oci|cloud|vpc|cmek)\b/.test(lower)) {
      role = 'cloud_engineering';
    } else if (/\b(dpa|baa|scc|dora|legal|contract)\b/.test(lower)) {
      role = 'partner_legal';
    }

    setRoutedRole(role);

    const mapped: ComplianceControl[] = [];

    if (/\b(fips|201|piv|hspd|icam|aal3|fasc-n|chuid|derived)\b/.test(lower)) {
      mapped.push(
        {
          id: 'FIPS-201-IAL3',
          fw: 'NIST FIPS PUB 201-3 §2.7 & SP 800-63A',
          title: 'IAL3 Identity Proofing & Dual-Official Separation',
          ev: 'Verify 1 Strong + 1 distinct secondary ID document, 10-print FBI NCHC / Tier 1 vetting, and strict separation of duties.',
          domain: 'PIV Proofing'
        },
        {
          id: 'FIPS-201-AAL3',
          fw: 'NIST FIPS PUB 201-3 §4.2.2 & §6.3.2',
          title: 'PKI-AUTH AAL3 Hardware Cryptography (FIPS 140 L2/L3)',
          ev: 'Enforce on-card non-exportable PIV Auth key (contact/VCI only), >=6-digit PIN (<=10 retries), and prohibit removed CHUID/VIS auth.',
          domain: 'ICAM Assurance'
        },
        {
          id: 'FIPS-201-REV18',
          fw: 'NIST FIPS PUB 201-3 §2.9.4 & §5.5',
          title: '<=18-Hour Termination, CRL/OCSP & Derived PIV Invalidation',
          ev: 'Revoke compromised/terminated PIV certificates + all SP 800-157 Derived PIV credentials within 18 hours; block public FASC-N cert HTTP listing.',
          domain: 'PKI Lifecycle'
        }
      );
    }

    if (role === 'hipaa_clinical' || /\b(hipaa|fhir|hospital)\b/.test(lower)) {
      mapped.push(
        { id: 'HIPAA-AC-01', fw: 'HIPAA §164.312(a)(1)', title: 'Unique User ID & Tenant Access Control', ev: 'Enforce per-tenant OAuth 2.0 / RBAC and zero cross-tenant reads.', domain: 'Clinical Access' },
        { id: 'HIPAA-AU-02', fw: 'HIPAA §164.312(b)', title: 'Tamper-Evident Audit Controls', ev: 'SHA-256 hash-chained audit logs with >= 365-day immutable retention.', domain: 'Audit Logging' },
        { id: 'HIPAA-TS-03', fw: 'HIPAA §164.312(e)(1)', title: 'TLS 1.3 + CMEK + Modified Retention', ev: 'Bind Cloud KMS/AWS KMS/OCI Vault CMEK and eligible HIPAA API endpoints.', domain: 'Data in Transit' }
      );
    }

    if (role === 'gov_regulatory' || /\b(sdaia|ndi|pdpl|nca|dammam|riyadh|ksa|gov)\b/.test(lower)) {
      mapped.push(
        { id: 'SDAIA-NDI-01', fw: 'SDAIA NDI v1.1 (14 Domains / 42 MQs)', title: 'Sovereign Data Residency Pinning', ev: 'Pin production to GCP me-central2 (Dammam) or OCI me-riyadh-1 (Riyadh).', domain: 'Data Sovereignty' },
        { id: 'SDAIA-OE-02', fw: 'SDAIA OE v5.0 (24 Metrics)', title: 'Operational Excellence & Health Probes', ev: 'Expose /api/health, multi-AZ failover, and OTLP telemetry.', domain: 'Operational Resiliency' },
        { id: 'NCA-ECC-03', fw: 'Saudi PDPL & NCA ECC-2 / CCC', title: 'Out-of-Band Secrets & Private Link', ev: 'Store all tokens in Secret Manager/Vault, enforce ZDR (store: false) & Private Link.', domain: 'Cyber Defenses' }
      );
    }

    mapped.push(
      { id: 'ISO-27001-A8', fw: 'ISO/IEC 27001:2022 & ISO 22989', title: 'ISMS & Qualified Human Oversight', ev: 'Mandatory human approval prior to legal, clinical, or regulatory reliance.', domain: 'ISMS Governance' },
      { id: 'CSA-CCM-411', fw: 'CSA CCM v4.1.1 (207 Controls)', title: 'Crosswalked IAM, KMS & Supply Chain', ev: 'Non-root immutable container digests (@sha256), WAFv2/NSGs, HSM CMEK.', domain: 'Cloud Security' },
      { id: 'OPN-DPA-01', fw: 'OpenAI DPA v.010126', title: 'Executed DPA & Zero Data Retention', ev: 'DocuSign C4AAE742-BF59-8870-8032-243E175A5140 · store: false enforced.', domain: 'Contractual DPA' }
    );

    setControls(mapped);
    setGapAnalysis(null);
  };

  const handleRunGapAnalysis = async () => {
    setLoadingGap(true);
    const result = await generateGapAnalysis(workloadInput, routedRole);
    setGapAnalysis(result);
    setLoadingGap(false);
  };

  React.useEffect(() => {
    performMapping(workloadInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-400">
            Tool: <code className="font-mono text-sky-400 bg-sovereign-950 px-1.5 py-0.5 rounded border border-sovereign-800">map_compliance_controls</code>
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('piv')}
              className="text-xs px-2.5 py-1 rounded-lg border border-sky-600/60 bg-sky-950/50 hover:bg-sky-900/60 text-sky-300 transition"
            >
              FIPS 201-3 PIV / ICAM
            </button>
            <button
              type="button"
              onClick={() => applyPreset('fhir')}
              className="text-xs px-2.5 py-1 rounded-lg border border-sovereign-700 bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 transition"
            >
              Hospital FHIR (Dammam)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('ksa')}
              className="text-xs px-2.5 py-1 rounded-lg border border-sovereign-700 bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 transition"
            >
              KSA Ministry (OCI Riyadh)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('cyber')}
              className="text-xs px-2.5 py-1 rounded-lg border border-sovereign-700 bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 transition"
            >
              SIEM / ISO 27001
            </button>
            <button
              type="button"
              onClick={() => applyPreset('legal')}
              className="text-xs px-2.5 py-1 rounded-lg border border-sovereign-700 bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 transition"
            >
              OpenAI DPA &amp; BAA
            </button>
          </div>
        </div>

        <textarea
          rows={3}
          value={workloadInput}
          onChange={(e) => setWorkloadInput(e.target.value)}
          className="w-full text-xs font-mono p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 focus:outline-none focus:border-sky-500"
          placeholder="Describe target cloud workload, geographic region, and required regulatory standard..."
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-400">
            Routes automatically to specialist agent and synthesizes evidence checklists.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => performMapping(workloadInput)}
              className="text-xs font-bold px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white shadow-lg transition"
            >
              Map Compliance Controls
            </button>
            <button
              type="button"
              onClick={handleRunGapAnalysis}
              disabled={loadingGap}
              className="text-xs font-semibold px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-lg transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loadingGap ? 'Analyzing...' : 'AI Gap Analysis (Gemini 2.5)'}</span>
            </button>
          </div>
        </div>
      </div>

      {gapAnalysis && (
        <div className="bg-sovereign-900 border border-purple-800/50 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-purple-300 flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-400" />
              Sovereign AI Gap Analysis Verdict
            </h4>
            <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest px-2 py-0.5 rounded bg-purple-950/40 border border-purple-800/40">
              Gemini 2.5 Flash
            </span>
          </div>
          <div className="text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap bg-sovereign-950 p-4 rounded-xl border border-sovereign-800">
            {gapAnalysis}
          </div>
        </div>
      )}

      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sovereign-800">
          <div className="text-xs flex items-center gap-2">
            <Route className="w-4 h-4 text-sky-400" />
            <span>Routed Specialist:</span>
            <strong className="font-mono text-sky-300 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/50">
              {routedRole}
            </strong>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full border border-amber-500/30 bg-amber-950/30 text-amber-400">
              requiresHumanOversight: true
            </span>
            <span className="px-2.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-950/30 text-emerald-400">
              Partner ID: INb05jSOqI
            </span>
          </div>
        </div>

        <div className="grid grid