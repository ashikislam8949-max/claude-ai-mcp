import React, { useState, useMemo, useEffect } from 'react';
import { GCP_PARTNER_BENEFITS_CATALOG } from '../constants';
import {
  KsaSector,
  PartnerChannelTier,
  PartnerDealRegistration
} from '../types';
import { redactSensitiveData } from '../services/redactorService';
import { evaluatePartnerDealRegistration } from '../services/geminiService';
import {
  subscribeToPartnerDeals,
  savePartnerDeal,
  extendPartnerDealWindow,
  deletePartnerDeal
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  Handshake,
  ShieldCheck,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Trash2,
  CalendarPlus,
  Cloud,
  Lock,
  Building2
} from 'lucide-react';

interface PartnerDealPortalTabProps {
  user: User | null;
}

const KSA_SECTORS: KsaSector[] = [
  'KSA Ministry / Government',
  'Healthcare & Clinical FHIR',
  'SAMA Banking & FinTech',
  'Waqf & Endowment Authority',
  'Energy & Critical Infrastructure'
];

const CHANNEL_TIERS: PartnerChannelTier[] = [
  'Star Bridge Direct',
  'NoxProLab Co-Sell Partner',
  'Authorized KSA Reseller'
];

const SOVEREIGN_REGIONS: PartnerDealRegistration['sovereignRegion'][] = [
  'me-central2 (Dammam, GCP)',
  'me-riyadh-1 (Riyadh, OCI)',
  'me-central-1 (UAE, AWS)'
];

export const PartnerDealPortalTab: React.FC<PartnerDealPortalTabProps> = ({ user }) => {
  // Active Partner Channel Account Filter / Identity
  const [partnerAccountTag, setPartnerAccountTag] = useState<string>('partner_starbridge_ksa');
  const [partnerOrgName, setPartnerOrgName] = useState<string>('Star Bridge Sovereign Channel KSA');
  const [partnerTier, setPartnerTier] = useState<PartnerChannelTier>('NoxProLab Co-Sell Partner');

  // Opportunity Form State
  const [customerEntityName, setCustomerEntityName] = useState<string>(
    'Eastern Province Clinical Health Cluster (Dammam)'
  );
  const [ksaSector, setKsaSector] = useState<KsaSector>('Healthcare & Clinical FHIR');
  const [sovereignRegion, setSovereignRegion] = useState<PartnerDealRegistration['sovereignRegion']>(
    'me-central2 (Dammam, GCP)'
  );
  const [estimatedContractUsd, setEstimatedContractUsd] = useState<number>(45000);
  const [protectionWindowDays, setProtectionWindowDays] = useState<number>(90);
  const [requiresCmekAndPrivateLink, setRequiresCmekAndPrivateLink] = useState<boolean>(true);
  const [requiresHipaaOrPdplBoundary, setRequiresHipaaOrPdplBoundary] = useState<boolean>(true);
  const [architectureNotes, setArchitectureNotes] = useState<string>(
    'Deploy dedicated Cloud Run NOX gateway + Cloud SQL PostgreSQL in GCP Dammam (me-central2) with Cloud KMS CMEK and GSB/FHIR pre-redaction.'
  );

  // Deal Desk AI & Persistence state
  const [dealDeskPreview, setDealDeskPreview] = useState<string | null>(null);
  const [isEvaluatingDesk, setIsEvaluatingDesk] = useState<boolean>(false);
  const [isSubmittingDeal, setIsSubmittingDeal] = useState<boolean>(false);
  const [portalStatusMsg, setPortalStatusMsg] = useState<string | null>(null);
  const [deals, setDeals] = useState<PartnerDealRegistration[]>([]);

  // Simulated days forward to inspect deal expiration windows
  const [simulatedClockAdvanceDays, setSimulatedClockAdvanceDays] = useState<number>(0);

  // Subscribe to Firestore partnerDeals collection
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToPartnerDeals(
      user.uid,
      (cloudDeals) => setDeals(cloudDeals),
      (err) => console.warn('Partner deals listener handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  // Real-time GCP Partner Advantage INb05jSOqI (PB-1456283..PB-1456304) Eligibility Engine
  const eligibility = useMemo(() => {
    const isGcpDammam = sovereignRegion.includes('GCP');
    const meetsPilotMinimum = estimatedContractUsd >= 15000;
    const pb1456283Eligible = isGcpDammam && meetsPilotMinimum;

    const matchedBenefits: string[] = [];
    let incentiveUsd = 0;

    if (isGcpDammam) {
      // PB-1456283: Cloud Run v2 & GKE Sovereign Workload Credits
      matchedBenefits.push('PB-1456283');
      incentiveUsd += 5000;

      // PB-1456289: Managed Cloud SQL Postgres persistence
      matchedBenefits.push('PB-1456289');
      incentiveUsd += 3500;

      if (requiresCmekAndPrivateLink) {
        // PB-1456295: Cloud KMS HSM CMEK & Assured Workloads Co-Sell
        matchedBenefits.push('PB-1456295');
        incentiveUsd += 4000;
      }

      if (meetsPilotMinimum && requiresHipaaOrPdplBoundary) {
        // PB-1456304: KSA Public Sector / Healthcare Pilot POC Fund
        matchedBenefits.push('PB-1456304');
        incentiveUsd += 7500;
      }
    }

    // Cap total incentive credits at 35% of deal value so commercial economics stay realistic
    const cappedIncentiveUsd = Math.min(incentiveUsd, Math.round(estimatedContractUsd * 0.35));

    return {
      isGcpDammam,
      meetsPilotMinimum,
      pb1456283Eligible,
      matchedBenefits,
      cappedIncentiveUsd,
      estimatedSar: Math.round(estimatedContractUsd * 3.75)
    };
  }, [
    sovereignRegion,
    estimatedContractUsd,
    requiresCmekAndPrivateLink,
    requiresHipaaOrPdplBoundary
  ]);

  const sanitizedNotesPreview = useMemo(
    () => redactSensitiveData(architectureNotes),
    [architectureNotes]
  );

  const handleRunDealDeskReview = async () => {
    setIsEvaluatingDesk(true);
    const verdict = await evaluatePartnerDealRegistration({
      partnerOrgName,
      customerEntityName,
      ksaSector,
      sovereignRegion,
      estimatedContractUsd,
      pb1456283Eligible: eligibility.pb1456283Eligible,
      matchedBenefits: eligibility.matchedBenefits,
      sanitizedNotes: sanitizedNotesPreview.sanitizedText
    });
    setDealDeskPreview(verdict);
    setIsEvaluatingDesk(false);
  };

  const handleSubmitDealRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEntityName.trim() || !partnerOrgName.trim()) return;

    if (!user) {
      setPortalStatusMsg('Authenticating session — please retry in a second.');
      return;
    }

    setIsSubmittingDeal(true);
    const now = Date.now();
    const expiresAt = now + protectionWindowDays * 24 * 60 * 60 * 1000;
    const cleanCustomer = redactSensitiveData(customerEntityName.trim());
    const cleanPartner = redactSensitiveData(partnerOrgName.trim());
    const totalRedacted =
      sanitizedNotesPreview.redactedCount +
      cleanCustomer.redactedCount +
      cleanPartner.redactedCount;

    const dealCode = `DR-KSA-${Math.floor(100000 + Math.random() * 900000)}`;

    const payload: Omit<PartnerDealRegistration, 'id'> = {
      dealCode,
      partnerOrgName: cleanPartner.sanitizedText,
      partnerTier,
      partnerAccountTag,
      customerEntityName: cleanCustomer.sanitizedText,
      ksaSector,
      sovereignRegion,
      estimatedContractUsd,
      estimatedContractSar: eligibility.estimatedSar,
      requiresCmekAndPrivateLink,
      requiresHipaaOrPdplBoundary,
      pb1456283Eligible: eligibility.pb1456283Eligible,
      matchedBenefitIds: eligibility.matchedBenefits,
      estimatedIncentiveCreditsUsd: eligibility.cappedIncentiveUsd,
      protectionWindowDays,
      submittedAt: now,
      protectionExpiresAt: expiresAt,
      sanitizedArchitectureNotes: sanitizedNotesPreview.sanitizedText,
      redactedSecretsCount: totalRedacted,
      dealDeskVerdict: dealDeskPreview || undefined,
      status: eligibility.pb1456283Eligible ? 'PROTECTED' : 'PENDING_REVIEW'
    };

    try {
      await savePartnerDeal(user.uid, payload);
      setPortalStatusMsg(
        `Registered ${dealCode} in Firestore (${protectionWindowDays}-day protection window active).`
      );
      setTimeout(() => setPortalStatusMsg(null), 4000);
    } catch (err) {
      console.error('Failed to register partner deal:', err);
      setPortalStatusMsg('Failed to register deal in Cloud Firestore.');
    } finally {
      setIsSubmittingDeal(false);
    }
  };

  const handleExtendProtection = async (deal: PartnerDealRegistration) => {
    if (!user || !deal.id) return;
    const extraMs = 30 * 24 * 60 * 60 * 1000;
    const nextExpires = deal.protectionExpiresAt + extraMs;
    const nextDays = deal.protectionWindowDays + 30;
    await extendPartnerDealWindow(user.uid, deal.id, nextExpires, nextDays);
  };

  // Filter deals by active partner account or ALL view
  const visibleDeals = useMemo(() => {
    if (partnerAccountTag === 'ALL_CHANNEL_DEALS') return deals;
    return deals.filter((d) => d.partnerAccountTag === partnerAccountTag);
  }, [deals, partnerAccountTag]);

  const referenceNow = useMemo(
    () => Date.now() + simulatedClockAdvanceDays * 24 * 60 * 60 * 1000,
    [simulatedClockAdvanceDays]
  );

  const computeWindowState = (deal: PartnerDealRegistration) => {
    const remainingMs = deal.protectionExpiresAt - referenceNow;
    const daysLeft = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));

    if (daysLeft <= 0) {
      return {
        daysLeft,
        label: `EXPIRED (${Math.abs(daysLeft)}d ago)`,
        cls: 'bg-rose-950/80 border-rose-500/60 text-rose-300',
        barWidthClass: 'w-full bg-rose-500'
      };
    }
    if (daysLeft <= 15) {
      return {
        daysLeft,
        label: `EXPIRING SOON · ${daysLeft}d left`,
        cls: 'bg-amber-950/80 border-amber-500/60 text-amber-300',
        barWidthClass: 'w-1/5 bg-amber-400'
      };
    }
    if (daysLeft <= 45) {
      return {
        daysLeft,
        label: `PROTECTED · ${daysLeft}d left`,
        cls: 'bg-sky-950/80 border-sky-500/50 text-sky-300',
        barWidthClass: 'w-1/2 bg-sky-400'
      };
    }
    return {
      daysLeft,
      label: `PROTECTED · ${daysLeft}d left`,
      cls: 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300',
      barWidthClass: 'w-4/5 bg-emerald-400'
    };
  };

  const pipelineTotals = useMemo(() => {
    const totalUsd = visibleDeals.reduce((acc, d) => acc + d.estimatedContractUsd, 0);
    const pbEligibleCount = visibleDeals.filter((d) => d.pb1456283Eligible).length;
    const totalCreditsUsd = visibleDeals.reduce(
      (acc, d) => acc + (d.estimatedIncentiveCreditsUsd || 0),
      0
    );
    return { totalUsd, pbEligibleCount, totalCreditsUsd };
  }, [visibleDeals]);

  return (
    <div className="space-y-6">
      {/* Top Channel Portal Banner */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Handshake className="w-5 h-5 text-sky-400" />
              <h2 className="text-base font-bold text-white tracking-tight">
                Partner Deal Registration &amp; Sovereign Channel Portal (`/portal/partner`)
              </h2>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-sky-950/70 border border-sky-700/50 text-sky-300">
                Star Bridge · NoxProLab · GCP INb05jSOqI
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Submit sovereign KSA opportunities, automatically validate Google Cloud Partner Advantage <code className="text-cyan-300 font-mono">PB-1456283..PB-1456304</code> incentive eligibility, and track protected deal exclusivity windows in Cloud Firestore.
            </p>
          </div>

          {/* Partner Account Tenant Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <Lock className="w-4 h-4 text-sky-400" />
            <span className="text-xs text-slate-400">Partner Account:</span>
            <select
              value={partnerAccountTag}
              onChange={(e) => setPartnerAccountTag(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-700 text-white font-mono focus:outline-none focus:border-sky-500"
            >
              <option value="partner_starbridge_ksa">partner_starbridge_ksa (Direct)</option>
              <option value="partner_noxprolab_mena">partner_noxprolab_mena (Co-Sell)</option>
              <option value="partner_riyadh_si">partner_riyadh_si (Reseller)</option>
              <option value="ALL_CHANNEL_DEALS">Deal Desk Admin (All Channel Deals)</option>
            </select>
          </div>
        </div>

        {/* Pipeline Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-sovereign-800 text-xs">
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-0.5">
            <span className="text-slate-400">Registered Sovereign Pipeline:</span>
            <div className="text-lg font-mono font-black text-white">
              ${pipelineTotals.totalUsd.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">
                (SAR {Math.round(pipelineTotals.totalUsd * 3.75).toLocaleString()})
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-0.5">
            <span className="text-slate-400">PB-1456283 Qualified Opportunities:</span>
            <div className="text-lg font-mono font-black text-emerald-400">
              {pipelineTotals.pbEligibleCount} / {visibleDeals.length} Deals
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-0.5">
            <span className="text-slate-400">Estimated GCP Co-Sell / POC Credits:</span>
            <div className="text-lg font-mono font-black text-cyan-300">
              ${pipelineTotals.totalCreditsUsd.toLocaleString()} USD
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Deal Submission Form (Left) + Live PB-1456283 Validator & AI Deal Desk (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmitDealRegistration}
          className="lg:col-span-7 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4"
        >
          <div className="flex items-center justify-between border-b border-sovereign-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              Register New Sovereign KSA Opportunity
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Auto-Redacted Pre-Storage</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Partner Organization:</label>
              <input
                type="text"
                value={partnerOrgName}
                onChange={(e) => setPartnerOrgName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Channel Partner Tier:</label>
              <select
                value={partnerTier}
                onChange={(e) => setPartnerTier(e.target.value as PartnerChannelTier)}
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
              >
                {CHANNEL_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                Target KSA Customer Entity:
              </label>
              <input
                type="text"
                value={customerEntityName}
                onChange={(e) => setCustomerEntityName(e.target.value)}
                required
                placeholder="Ministry, Hospital Cluster, Bank, Waqf..."
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Regulated Industry Sector:</label>
              <select
                value={ksaSector}
                onChange={(e) => setKsaSector(e.target.value as KsaSector)}
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
              >
                {KSA_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Target Sovereign Cloud Region:</label>
              <select
                value={sovereignRegion}
                onChange={(e) =>
                  setSovereignRegion(
                    e.target.value as PartnerDealRegistration['sovereignRegion']
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono focus:outline-none focus:border-sky-500"
              >
                {SOVEREIGN_REGIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">Deal Protection Window:</label>
              <select
                value={protectionWindowDays}
                onChange={(e) => setProtectionWindowDays(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono focus:outline-none focus:border-sky-500"
              >
                <option value={60}>60 Days (Fast-Track Pilot)</option>
                <option value={90}>90 Days (Standard Commercial Lock)</option>
                <option value={180}>180 Days (KSA Ministry / Etimad RFP)</option>
              </select>
            </div>
          </div>

          {/* Estimated Deal Value Slider */}
          <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-300">Estimated Annual / Pilot Contract Value:</span>
              <span className="font-mono font-bold text-emerald-400">
                ${estimatedContractUsd.toLocaleString()} USD · SAR {eligibility.estimatedSar.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min="5000"
              max="250000"
              step="5000"
              value={estimatedContractUsd}
              onChange={(e) => setEstimatedContractUsd(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>$5k Advisory</span>
              <span>$15k Pilot SOW Threshold (PB-1456283)</span>
              <span>$250k Enterprise</span>
            </div>
          </div>

          {/* Technical Sovereign Checkboxes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresCmekAndPrivateLink}
                onChange={(e) => setRequiresCmekAndPrivateLink(e.target.checked)}
                className="w-4 h-4 accent-sky-500 rounded"
              />
              <span>Cloud KMS HSM CMEK + Private Link</span>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresHipaaOrPdplBoundary}
                onChange={(e) => setRequiresHipaaOrPdplBoundary(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded"
              />
              <span>Saudi PDPL / HIPAA ZDR Boundary</span>
            </label>
          </div>

          {/* Architecture Scope Notes */}
          <div className="space-y-1 text-xs">
            <label className="font-semibold text-slate-300">
              Sovereign Workload &amp; National Platform Scope:
            </label>
            <textarea
              rows={3}
              value={architectureNotes}
              onChange={(e) => setArchitectureNotes(e.target.value)}
              className="w-full p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 font-mono text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleRunDealDeskReview}
              disabled={isEvaluatingDesk}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {isEvaluatingDesk ? 'Evaluating Deal...' : 'AI Deal-Desk Review (Gemini 2.5)'}
              </span>
            </button>

            <button
              type="submit"
              disabled={isSubmittingDeal}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSubmittingDeal
                  ? 'Registering in Firestore...'
                  : `Submit & Lock ${protectionWindowDays}-Day Deal Protection`}
              </span>
            </button>
          </div>

          {portalStatusMsg && (
            <p className="text-xs font-mono text-emerald-400">{portalStatusMsg}</p>
          )}
        </form>

        {/* Right Column: Live GCP PB-1456283 Eligibility Validator & AI Deal Desk Memo */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-sovereign-800 pb-3">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  GCP `INb05jSOqI` (`PB-1456283`) Validator
                </h3>
              </div>
              <span
                className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded border ${
                  eligibility.pb1456283Eligible
                    ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                    : 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                }`}
              >
                {eligibility.pb1456283Eligible ? 'PB-1456283 ELIGIBLE' : 'CONDITIONAL / NON-GCP'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                <span className="text-slate-300">1. GCP Sovereign KSA Region (`me-central2`):</span>
                <span
                  className={`font-mono font-bold ${
                    eligibility.isGcpDammam ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {eligibility.isGcpDammam ? 'PASS' : 'OCI / AWS SELECTED'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                <span className="text-slate-300">2. Paid Pilot SOW Floor (&gt;= $15,000 USD):</span>
                <span
                  className={`font-mono font-bold ${
                    eligibility.meetsPilotMinimum ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {eligibility.meetsPilotMinimum ? 'PASS' : 'BELOW $15K FLOOR'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex items-center justify-between">
                <span className="text-slate-300">3. Estimated Partner Benefit Allocation:</span>
                <strong className="font-mono text-cyan-300">
                  ${eligibility.cappedIncentiveUsd.toLocaleString()} USD
                </strong>
              </div>
            </div>

            {/* Benefit Catalog Match List */}
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase">
                Matched `PB-1456283..PB-1456304` Benefit Grants:
              </span>
              {GCP_PARTNER_BENEFITS_CATALOG.map((grant) => {
                const matched = eligibility.matchedBenefits.includes(grant.benefitId);
                return (
                  <div
                    key={grant.benefitId}
                    className={`p-3 rounded-xl border text-xs space-y-1 transition ${
                      matched
                        ? 'bg-emerald-950/20 border-emerald-700/50 text-slate-200'
                        : 'bg-sovereign-950/60 border-sovereign-800/70 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold flex items-center gap-1.5">
                        {matched ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-slate-600" />
                        )}
                        {grant.benefitId}
                      </span>
                      <span>Cap: ${grant.allocationCapUsd.toLocaleString()}</span>
                    </div>
                    <div className="font-semibold text-[11px]">{grant.title}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Deal Desk Review Output */}
          {dealDeskPreview && (
            <div className="bg-sovereign-900 border border-purple-700/50 rounded-2xl p-4 shadow-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Channel Deal-Desk Assessment
                </span>
                <span className="text-[10px] font-mono text-slate-400">Gemini 2.5 Flash</span>
              </div>
              <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
                {dealDeskPreview}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Firestore Protected Deal Registrations & Expiration Window Tracker */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-sovereign-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              Firestore Protected Deal Registry &amp; Expiration Windows ({visibleDeals.length})
            </h3>
            <p className="text-xs text-slate-400">
              Real-time exclusivity countdowns stored in Cloud Firestore for <code className="text-sky-300 font-mono">{partnerAccountTag}</code>.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-mono">Simulate Days Elapsed:</span>
            <input
              type="range"
              min="0"
              max="120"
              step="15"
              value={simulatedClockAdvanceDays}
              onChange={(e) => setSimulatedClockAdvanceDays(parseInt(e.target.value, 10))}
              className="w-28 h-1.5 bg-sovereign-950 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
            <span className="font-mono font-bold text-sky-300">+{simulatedClockAdvanceDays}d</span>
          </div>
        </div>

        {visibleDeals.length === 0 ? (
          <div className="p-6 rounded-xl bg-sovereign-950 border border-sovereign-800 text-center text-xs text-slate-400">
            No registered deals under <code className="font-mono text-sky-300">{partnerAccountTag}</code> yet. Submit a sovereign KSA opportunity above to lock channel exclusivity and validate `PB-1456283` credits.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleDeals.map((deal) => {
              const win = computeWindowState(deal);
              return (
                <div
                  key={deal.id || deal.dealCode}
                  className="p-4 rounded-2xl bg-sovereign-950 border border-sovereign-800 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sky-400 bg-sky-950/50 px-2.5 py-0.5 rounded border border-sky-800/50">
                        {deal.dealCode}
                      </span>
                      <strong className="text-sm text-white">{deal.customerEntityName}</strong>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sovereign-900 border border-sovereign-700 text-slate-300">
                        {deal.ksaSector}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded border ${win.cls}`}>
                        {win.label}
                      </span>
                      {deal.pb1456283Eligible && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-700/50 text-cyan-300">
                          PB-1456283 (+${deal.estimatedIncentiveCreditsUsd.toLocaleString()})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expiration Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-sovereign-900 overflow-hidden border border-sovereign-800">
                    <div className={`h-full transition-all duration-500 ${win.barWidthClass}`} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] text-slate-400">
                    <div>
                      <strong className="text-slate-300">Partner:</strong> {deal.partnerOrgName} ({deal.partnerTier})
                    </div>
                    <div>
                      <strong className="text-slate-300">Region:</strong>{' '}
                      <span className="font-mono text-emerald-300">{deal.sovereignRegion}</span>
                    </div>
                    <div>
                      <strong className="text-slate-300">Contract Value:</strong>{' '}
                      <span className="font-mono text-white">
                        ${deal.estimatedContractUsd.toLocaleString()} (SAR {deal.estimatedContractSar.toLocaleString()})
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] font-mono text-slate-300 bg-sovereign-900 p-2.5 rounded-xl border border-sovereign-800">
                    {deal.sanitizedArchitectureNotes}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-sovereign-800/80">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
                      <span>Benefits: {deal.matchedBenefitIds.join(', ') || 'Standard Channel'}</span>
                      <span>·</span>
                      <span>Expires: {new Date(deal.protectionExpiresAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {deal.id && (
                        <button
                          type="button"
                          onClick={() => handleExtendProtection(deal)}
                          className="px-2.5 py-1 rounded-lg bg-sovereign-850 hover:bg-sky-600 text-slate-200 hover:text-white border border-sovereign-700 text-[11px] font-mono flex items-center gap-1 transition"
                          title="Extend Deal Protection by +30 Days"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Extend +30d</span>
                        </button>
                      )}
                      {deal.id && (
                        <button
                          type="button"
                          onClick={() => user && deletePartnerDeal(user.uid, deal.id!)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition"
                          title="Delete deal registration"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
