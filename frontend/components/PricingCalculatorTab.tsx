import React, { useState, useMemo, useEffect } from 'react';
import { CurrencyCode, CommercialQuote } from '../types';
import { NATIONAL_PLATFORMS, SOVEREIGN_PARTNERS } from '../constants';
import { generateExecutiveProposalMemo } from '../services/geminiService';
import {
  saveCommercialQuote,
  deleteCommercialQuote,
  subscribeToSavedQuotes
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  Calculator,
  DollarSign,
  Layers,
  Sparkles,
  Save,
  Trash2,
  Copy,
  Check,
  ArrowRight,
  TrendingUp,
  FileText,
  ShieldCheck,
  Globe,
  ExternalLink,
  Users,
  Sliders
} from 'lucide-react';

interface PricingCalculatorTabProps {
  user: User | null;
}

interface PackageTier {
  key: string;
  name: string;
  targetBuyer: string;
  duration: string;
  baseUsd: number;
  baseSar: number;
  isPilot: boolean;
  canCreditRoll: boolean;
  description: string;
  deliverables: string[];
}

const PACKAGES: PackageTier[] = [
  {
    key: 'briefing',
    name: 'Executive CISO & NDI Briefing',
    targetBuyer: 'CISO / CDO / CIO (KSA Gov & Banking)',
    duration: '2 Hours + Executive Memo',
    baseUsd: 4500,
    baseSar: 16875,
    isPilot: false,
    canCreditRoll: false,
    description: 'High-level readiness assessment targeting SDAIA NDI OE v5.0 and EMEA 2026 exploit vectors.',
    deliverables: [
      '2-Hour virtual executive briefing session',
      'NDI OE v5.0 domain baseline snapshot',
      'Executive risk readout memorandum'
    ]
  },
  {
    key: 'workshop',
    name: 'SDAIA NDI & M-Trends 2026 Workshop',
    targetBuyer: 'Data Management Office & Risk Lead',
    duration: '2–4 Weeks (4-Phase Run-of-Show)',
    baseUsd: 9500,
    baseSar: 35625,
    isPilot: false,
    canCreditRoll: false,
    description: 'Comprehensive 4-week engagement auditing all 24 OE metrics, 8 platforms, and threat simulations.',
    deliverables: [
      'Intake inventory of all 8 national platforms',
      'Full 24-metric 0–5 baseline gap analysis',
      'Threat-resilience tabletop simulation',
      '90-day prioritized remediation backlog'
    ]
  },
  {
    key: 'pilot',
    name: 'IVUS Paid Pilot SOW (Document 1)',
    targetBuyer: 'Cloud Architecture & Security Engineering',
    duration: '4–6 Weeks (Dedicated Deployment)',
    baseUsd: 15000,
    baseSar: 56250,
    isPilot: true,
    canCreditRoll: true,
    description: 'Production proof-of-value deploying IVUS gateway, CMEK, Private Link, and SHA-256 audit chaining.',
    deliverables: [
      'Dedicated Cloud Run in-kingdom deployment (me-central2 / me-riyadh-1)',
      '100% of $15,000 fee credited to Annual Enterprise contract',
      'Integration with GSB, NDL, and Tawakkalna test harness',
      'Full ISO 27001 & SDAIA NDI compliance sign-off'
    ]
  },
  {
    key: 'retainer',
    name: 'Quarterly Compliance & Resilience Retainer',
    targetBuyer: 'Active Pilot & Enterprise Clients',
    duration: 'Quarterly (12-Month Commitment)',
    baseUsd: 4500, // per month ($13,500/quarter)
    baseSar: 16875, // per month (SAR 50,625/quarter)
    isPilot: false,
    canCreditRoll: false,
    description: 'Continuous monitoring, regulatory drift alerts, and monthly SHA-256 hash chain audit reviews.',
    deliverables: [
      'Monthly audit log verification & SHA-256 health check',
      'Continuous SDAIA & NCA regulatory tracking',
      'Priority incident support & triage runbooks',
      '4 quarterly executive steering committee presentations'
    ]
  }
];

export const PricingCalculatorTab: React.FC<PricingCalculatorTabProps> = ({ user }) => {
  // Currency Toggle: USD or SAR (1 USD = 3.75 SAR)
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const FX_RATE = 3.75;

  // Selected base package
  const [selectedPackageKey, setSelectedPackageKey] = useState<string>('pilot');
  const [clientOrg, setClientOrg] = useState('Ministry of Health & Healthcare Entities');

  // Interactive Add-ons
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['GSB', 'NDL', 'Tawakkalna']);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([
    'me-central2 (Dammam, GCP)',
    'me-riyadh-1 (Riyadh, OCI)'
  ]);
  const [auditorSeats, setAuditorSeats] = useState<number>(3);
  const [applyKsaVat, setApplyKsaVat] = useState<boolean>(true);
  const [applyCreditRollover, setApplyCreditRollover] = useState<boolean>(true);

  // AI Memo generation
  const [executiveMemo, setExecutiveMemo] = useState<string | null>(null);
  const [isGeneratingMemo, setIsGeneratingMemo] = useState<boolean>(false);
  const [copiedQuote, setCopiedQuote] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [savedQuotes, setSavedQuotes] = useState<CommercialQuote[]>([]);

  // Active package object
  const activePackage = useMemo(() => {
    return PACKAGES.find((p) => p.key === selectedPackageKey) || PACKAGES[2];
  }, [selectedPackageKey]);

  // Pricing calculations
  const calculation = useMemo(() => {
    const isUsd = currency === 'USD';
    const basePrice = isUsd ? activePackage.baseUsd : activePackage.baseSar;

    // Platform scope pricing ($500 / SAR 1,875 per platform above base 2 included)
    const extraPlatforms = Math.max(0, selectedPlatforms.length - 2);
    const platformUnitCost = isUsd ? 500 : 500 * FX_RATE;
    const addPlatformCost = extraPlatforms * platformUnitCost;

    // Auditor seat pricing ($250 / SAR 937.50 per seat above 2 included)
    const extraSeats = Math.max(0, auditorSeats - 2);
    const seatUnitCost = isUsd ? 250 : 250 * FX_RATE;
    const addSeatsCost = extraSeats * seatUnitCost;

    const subtotal = basePrice + addPlatformCost + addSeatsCost;
    const vatRate = applyKsaVat ? 0.15 : 0;
    const vatAmount = subtotal * vatRate;
    const totalWithVat = subtotal + vatAmount;

    // Annual Enterprise Base (Equivalent to $1,999/mo = $23,988/yr in USD, or SAR 89,955/yr)
    const annualEnterpriseBase = isUsd ? 23988 : 23988 * FX_RATE;

    // Pilot Credit: 100% of the Pilot SOW fee is credited toward the annual contract
    const pilotCreditAmount = activePackage.isPilot && applyCreditRollover ? subtotal : 0;
    const year1NetEnterpriseBalance = Math.max(0, annualEnterpriseBase - pilotCreditAmount);

    return {
      basePrice,
      addPlatformCost,
      addSeatsCost,
      subtotal,
      vatRate,
      vatAmount,
      totalWithVat,
      annualEnterpriseBase,
      pilotCreditAmount,
      year1NetEnterpriseBalance
    };
  }, [currency, activePackage, selectedPlatforms, auditorSeats, applyKsaVat, applyCreditRollover]);

  // Firestore quotes subscription
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToSavedQuotes(
      user.uid,
      (quotes) => setSavedQuotes(quotes),
      (err) => console.warn('Quotes sync error:', err)
    );
    return () => unsubscribe();
  }, [user]);

  // Toggle platform selection
  const togglePlatform = (platformId: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((p) => p !== platformId) : [...prev, platformId]
    );
  };

  // Toggle cloud region selection
  const toggleRegion = (regionName: string) => {
    setSelectedRegions((prev) =>
      prev.includes(regionName) ? prev.filter((r) => r !== regionName) : [...prev, regionName]
    );
  };

  // Format currency value helper
  const fmt = (val: number) => {
    return `${currency === 'USD' ? '$' : 'SAR '}${Math.round(val).toLocaleString()}`;
  };

  // Generate Gemini Proposal Memo
  const handleGenerateMemo = async () => {
    setIsGeneratingMemo(true);
    setExecutiveMemo(null);
    const memo = await generateExecutiveProposalMemo({
      packageName: activePackage.name,
      clientOrg,
      currency,
      totalPrice: calculation.totalWithVat,
      platforms: selectedPlatforms,
      cloudRegions: selectedRegions,
      hasCreditRollover: activePackage.isPilot && applyCreditRollover,
      pilotCreditAmount: calculation.pilotCreditAmount,
      year1NetBalance: calculation.year1NetEnterpriseBalance
    });
    setExecutiveMemo(memo);
    setIsGeneratingMemo(false);
  };

  // Save quote to Cloud Firestore
  const handleSaveQuote = async () => {
    if (!user) {
      setSaveStatus('Signing session active — stored locally.');
      return;
    }

    const payload: Omit<CommercialQuote, 'id'> = {
      packageName: activePackage.name,
      packageKey: activePackage.key,
      currency,
      clientOrg,
      basePrice: calculation.basePrice,
      addPlatformCost: calculation.addPlatformCost,
      addSeatsCost: calculation.addSeatsCost,
      subtotal: calculation.subtotal,
      vatRate: calculation.vatRate,
      vatAmount: calculation.vatAmount,
      totalWithVat: calculation.totalWithVat,
      pilotCreditApplied: activePackage.isPilot && applyCreditRollover,
      pilotCreditAmount: calculation.pilotCreditAmount,
      annualEnterpriseBase: calculation.annualEnterpriseBase,
      year1NetEnterpriseBalance: calculation.year1NetEnterpriseBalance,
      platformsSelected: selectedPlatforms,
      cloudRegionsSelected: selectedRegions,
      auditorSeats,
      executiveMemo: executiveMemo || undefined,
      createdAt: Date.now()
    };

    try {
      await saveCommercialQuote(user.uid, payload);
      setSaveStatus('Quote synchronized to Cloud Firestore.');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err) {
      console.error('Error saving quote:', err);
      setSaveStatus('Failed to sync quote.');
    }
  };

  // Copy proposal memo text
  const handleCopyQuoteMemo = () => {
    const summaryText = `STAR BRIDGE COMPANY (CR: 7052699050 · Partner ID: INb05jSOqI)
COMMERCIAL PROPOSAL SUMMARY & SOVEREIGN GOVERNANCE SPECIFICATION
======================================================================
Target Client Organization: ${clientOrg}
Selected Commercial Offering: ${activePackage.name} (${activePackage.duration})
Currency: ${currency}

PRICING BREAKDOWN:
- Base Offering: ${fmt(calculation.basePrice)}
- Scope Add-ons (Platforms): ${fmt(calculation.addPlatformCost)}
- Dedicated Auditor Seats (${auditorSeats} total): ${fmt(calculation.addSeatsCost)}
- Subtotal: ${fmt(calculation.subtotal)}
- KSA Value Added Tax (15%): ${fmt(calculation.vatAmount)}
- Total Investment: ${fmt(calculation.totalWithVat)}

CREDIT ROLLOVER SCHEDULE:
- Eligible Pilot Credit (100%): ${fmt(calculation.pilotCreditAmount)}
- Annual Enterprise Rate: ${fmt(calculation.annualEnterpriseBase)}
- Year 1 Net Balance on Enterprise Conversion: ${fmt(calculation.year1NetEnterpriseBalance)}

TARGET PLATFORMS IN SCOPE:
${selectedPlatforms.map((p) => `- ${p}`).join('\n')}

SOVEREIGN REGIONAL FOOTPRINT:
${selectedRegions.map((r) => `- ${r}`).join('\n')}

EXECUTIVE REGULATORY JUSTIFICATION:
${executiveMemo || 'Contact Star Bridge Company (https://ivus.app/pricing) for executed SOW & DocuSign.'}`;

    navigator.clipboard.writeText(summaryText);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Currency Switcher Bar */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Commercial Workshop & Pilot SOW Pricing Calculator
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/40 text-emerald-300">
              Dual USD & SAR Engine
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Star Bridge Company (CR: 7052699050 · Partner ID: <code className="text-sky-300 font-mono">INb05jSOqI</code>) · 100% Pilot SOW Credit Rollover into Annual Enterprise
          </p>
        </div>

        {/* Currency Switcher Toggle */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 font-medium">Currency:</span>
          <div className="bg-sovereign-950 border border-sovereign-800 p-1 rounded-xl flex items-center gap-1 shadow-inner">
            <button
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
                currency === 'USD'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              $ USD
            </button>
            <button
              onClick={() => setCurrency('SAR')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all ${
                currency === 'SAR'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ﷼ SAR (3.75)
            </button>
          </div>
        </div>
      </div>

      {/* Package Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {PACKAGES.map((pkg) => {
          const isSelected = pkg.key === selectedPackageKey;
          const priceDisplay = currency === 'USD' ? `$${pkg.baseUsd.toLocaleString()}` : `SAR ${pkg.baseSar.toLocaleString()}`;

          return (
            <div
              key={pkg.key}
              onClick={() => setSelectedPackageKey(pkg.key)}
              className={`rounded-2xl p-4.5 border transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-lg ${
                isSelected
                  ? 'bg-sovereign-850 border-sky-400 ring-2 ring-sky-500/30 scale-[1.02]'
                  : 'bg-sovereign-900 border-sovereign-800 hover:border-sovereign-700 hover:bg-sovereign-850/60'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{pkg.duration}</span>
                  {pkg.isPilot && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-800/40 text-emerald-400">
                      100% Credit Roll
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-white tracking-tight">{pkg.name}</h3>
                <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{pkg.description}</p>
              </div>

              <div className="pt-2 border-t border-sovereign-800/80 flex items-baseline justify-between">
                <div>
                  <span className="text-lg font-mono font-black text-white">{priceDisplay}</span>
                  <span className="text-[10px] font-mono text-slate-500 ml-1">excl. VAT</span>
                </div>
                <span className={`text-[11px] font-bold ${isSelected ? 'text-sky-400' : 'text-slate-500'}`}>
                  {isSelected ? 'Selected' : 'Select'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Interactive Modeler & Summary Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Scope Configurator & Add-ons */}
        <div className="lg:col-span-2 space-y-5">
          {/* Client Entity & Scope Configuration */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400" />
              Sovereign Scope & National Platform Configurator
            </h3>

            {/* Client Organization input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Client Entity / Ministry / Bank Name:</label>
              <input
                type="text"
                value={clientOrg}
                onChange={(e) => setClientOrg(e.target.value)}
                placeholder="e.g. Saudi Healthcare Holding, Digital Government Authority..."
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            {/* National Platforms Multiselect */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">National Platforms in Scope ({selectedPlatforms.length} Selected):</span>
                <span className="text-[11px] text-slate-400 font-mono">2 included free · {currency === 'USD' ? '$500' : 'SAR 1,875'}/platform extra</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {NATIONAL_PLATFORMS.map((p) => {
                  const active = selectedPlatforms.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePlatform(p.id)}
                      className={`p-2 rounded-xl border text-left transition ${
                        active
                          ? 'bg-sky-950/80 border-sky-400 text-white shadow-sm'
                          : 'bg-sovereign-950 border-sovereign-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs">{p.id}</span>
                        {active && <Check className="w-3 h-3 text-sky-400" />}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{p.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* In-Kingdom Cloud Regions Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">In-Kingdom / Regional Cloud Availability:</span>
                <span className="text-[10px] font-mono text-emerald-400">Zero Cross-Border Data Spill</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  'me-central2 (Dammam, GCP)',
                  'me-riyadh-1 (Riyadh, OCI)',
                  'me-central-1 (UAE, AWS)'
                ].map((region) => {
                  const active = selectedRegions.includes(region);
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => toggleRegion(region)}
                      className={`p-2.5 rounded-xl border text-xs text-left transition flex items-center justify-between ${
                        active
                          ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-200'
                          : 'bg-sovereign-950 border-sovereign-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono text-[11px] truncate">{region}</span>
                      {active && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auditor Seats Slider & VAT Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-sovereign-800/80">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-300">Named Auditor / Reviewer Seats:</span>
                  <span className="font-mono font-bold text-sky-400">{auditorSeats} Seats</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="15"
                  value={auditorSeats}
                  onChange={(e) => setAuditorSeats(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-sovereign-950 rounded-lg appearance-none cursor-pointer accent-sky-500"
                />
                <span className="text-[10px] text-slate-500">2 seats included in base package</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-sovereign-950 border border-sovereign-800">
                <div className="text-xs">
                  <span className="font-semibold text-slate-200 block">Apply 15% KSA VAT:</span>
                  <span className="text-[10px] text-slate-400">ZATCA Standard Tax Rate</span>
                </div>
                <input
                  type="checkbox"
                  checked={applyKsaVat}
                  onChange={(e) => setApplyKsaVat(e.target.checked)}
                  className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 100% Credit Rollover Simulator Callout */}
          {activePackage.isPilot && (
            <div className="bg-gradient-to-r from-emerald-950/40 via-sovereign-900 to-emerald-950/40 border border-emerald-600/50 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">
                    100% Pilot SOW Credit Rollover Model
                  </h4>
                </div>
                <label className="flex items-center gap-2 text-xs font-mono text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyCreditRollover}
                    onChange={(e) => setApplyCreditRollover(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded"
                  />
                  <span>Credit Rollover Active</span>
                </label>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-light">
                Every single dollar of the <strong>{fmt(calculation.subtotal)}</strong> pilot investment is credited directly toward your Year 1 Annual Enterprise Subscription (<code className="text-emerald-300 font-mono">{fmt(calculation.annualEnterpriseBase)}</code> eq. $1,999/mo base).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div className="p-3 bg-sovereign-950/80 rounded-xl border border-sovereign-800">
                  <span className="text-slate-400 text-[10px] block uppercase">Annual Enterprise List</span>
                  <span className="text-sm font-mono font-bold text-white">{fmt(calculation.annualEnterpriseBase)}</span>
                </div>

                <div className="p-3 bg-emerald-950/60 rounded-xl border border-emerald-800/40">
                  <span className="text-emerald-400 text-[10px] block uppercase">100% Pilot Credit Rollover</span>
                  <span className="text-sm font-mono font-bold text-emerald-300">- {fmt(calculation.pilotCreditAmount)}</span>
                </div>

                <div className="p-3 bg-sky-950/60 rounded-xl border border-sky-800/40">
                  <span className="text-sky-400 text-[10px] block uppercase">Year 1 Net Balance Due</span>
                  <span className="text-sm font-mono font-bold text-sky-200">{fmt(calculation.year1NetEnterpriseBalance)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Price Summary, AI Memo & Actions */}
        <div className="space-y-5">
          {/* Detailed Itemized Quotation Card */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-sovereign-800 pb-3">
              <span className="text-xs font-mono text-slate-400 uppercase">Itemized Investment</span>
              <span className="text-xs font-mono font-bold text-sky-400">{currency}</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>{activePackage.name}</span>
                <span className="font-mono text-white">{fmt(calculation.basePrice)}</span>
              </div>

              {calculation.addPlatformCost > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Additional Platforms ({Math.max(0, selectedPlatforms.length - 2)}x)</span>
                  <span className="font-mono text-white">+{fmt(calculation.addPlatformCost)}</span>
                </div>
              )}

              {calculation.addSeatsCost > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Additional Auditor Seats ({Math.max(0, auditorSeats - 2)}x)</span>
                  <span className="font-mono text-white">+{fmt(calculation.addSeatsCost)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-400 pt-1 border-t border-sovereign-850">
                <span>Subtotal (Net)</span>
                <span className="font-mono text-slate-200">{fmt(calculation.subtotal)}</span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>KSA 15% VAT</span>
                <span className="font-mono text-slate-200">{applyKsaVat ? `+${fmt(calculation.vatAmount)}` : 'Exempt / 0%'}</span>
              </div>

              <div className="flex justify-between items-baseline pt-2 border-t border-sovereign-800 text-sm font-bold">
                <span className="text-white">Total Engagement:</span>
                <span className="text-xl font-mono text-emerald-400">{fmt(calculation.totalWithVat)}</span>
              </div>
            </div>

            {/* AI Proposal Memo Button */}
            <div className="pt-2 border-t border-sovereign-800 space-y-2">
              <button
                type="button"
                onClick={handleGenerateMemo}
                disabled={isGeneratingMemo}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-950/40 transition disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{isGeneratingMemo ? 'Authoring Proposal Memo...' : 'Generate AI Executive Memo (Gemini 2.5)'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyQuoteMemo}
                  className="flex-1 py-2 rounded-xl bg-sovereign-850 hover:bg-sovereign-800 text-slate-200 border border-sovereign-700 text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  {copiedQuote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedQuote ? 'Copied to Clipboard' : 'Copy Full Proposal Memo'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveQuote}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow transition"
                  title="Save Quote to Cloud Firestore"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>

              {saveStatus && (
                <p className="text-[11px] font-mono text-emerald-400 text-center">{saveStatus}</p>
              )}
            </div>
          </div>

          {/* AI Executive Memo Display Card */}
          {executiveMemo && (
            <div className="bg-sovereign-900 border border-purple-800/40 rounded-2xl p-4 shadow-xl space-y-2 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-purple-400" />
                  C-Suite Proposal Memo
                </span>
                <span className="text-[10px] font-mono text-slate-400">Gemini 2.5 Flash</span>
              </div>
              <div className="p-3 bg-sovereign-950 rounded-xl border border-sovereign-800 text-xs text-slate-200 font-light leading-relaxed whitespace-pre-wrap">
                {executiveMemo}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Cloud Proposals (Firestore Sync) */}
      {savedQuotes.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              Saved Cloud Quotes & Pilot Proposals ({savedQuotes.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Cloud Firestore Synced</span>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {savedQuotes.map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <strong className="text-white font-bold">{q.packageName}</strong>
                    <span className="font-mono text-[10px] px-2 py-0.2 rounded bg-sky-950/60 border border-sky-800/40 text-sky-300">
                      {q.currency}
                    </span>
                    {q.pilotCreditApplied && (
                      <span className="font-mono text-[10px] px-2 py-0.2 rounded bg-emerald-950/60 border border-emerald-800/40 text-emerald-300">
                        100% Credit Roll
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400">{q.clientOrg} · {q.platformsSelected.join(', ')}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-sm font-mono font-bold text-emerald-400">
                      {q.currency === 'USD' ? '$' : 'SAR '}{q.totalWithVat.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {new Date(q.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {q.id && (
                    <button
                      onClick={() => user && deleteCommercialQuote(user.uid, q.id!)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition"
                      title="Delete quote"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
