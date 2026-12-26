import React, { useState, useMemo, useEffect } from 'react';
import {
  FIPS_201_AUTH_MECHANISMS,
  FIPS_201_OIDS,
  FIPS_201_IDENTITY_DOCS,
  FIPS_201_LIFECYCLE_ACTIVITIES
} from '../constants';
import {
  FipsAuthMechanismId,
  FipsAccessEnvironment,
  Fips201AuditRecord
} from '../types';
import { evaluateFips201Conformance } from '../services/geminiService';
import {
  subscribeToFips201Audits,
  saveFips201Audit,
  deleteFips201Audit
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import {
  CreditCard,
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Lock,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Sparkles,
  Copy,
  Check,
  Save,
  Trash2,
  Layers,
  FileCode2,
  Clock,
  UserCheck,
  RefreshCw
} from 'lucide-react';

interface Fips201PivTabProps {
  user: User | null;
}

// Formats cardholder name per FIPS 201-3 §4.1.4.1 Zone 2F & Table 4-1
function formatZone2FName(surname: string, givenNames: string): {
  lines: string[];
  ptSizeLabel: string;
  truncated: boolean;
} {
  const cleanPrimary = surname.trim().toUpperCase().replace(/[^A-Z0-9 '.-]/g, '') || 'DOE';
  const cleanSecondary = givenNames.trim().toUpperCase().replace(/[^A-Z0-9 '.-]/g, '') || 'JOHN';
  const combinedLength = cleanPrimary.length + cleanSecondary.length + 2;

  if (cleanPrimary.length <= 18 && cleanSecondary.length <= 18) {
    return {
      lines: [`${cleanPrimary},`, cleanSecondary],
      ptSizeLabel: '10 pt Arial Bold (2 lines)',
      truncated: false
    };
  }

  const fullStr = `${cleanPrimary}, ${cleanSecondary}`;
  if (combinedLength <= 44) {
    const l1 = `${ fullStr.slice(0, 21)}>`;
    const l2 = fullStr.slice(21, 44);
    return {
      lines: [l1, l2],
      ptSizeLabel: '8 pt Arial Bold (Wrapped w/ ">")',
      truncated: false
    };
  }

  const maxChars = 69;
  const isTrunc = fullStr.length > maxChars;
  const clipped = fullStr.slice(0, maxChars);
  const l1 = `${clipped.slice(0, 23)}>`;
  const l2 = `${clipped.slice(23, 46)}>`;
  const l3 = clipped.slice(46, 69);

  return {
    lines: [l1, l2, l3],
    ptSizeLabel: isTrunc ? '7 pt Arial Bold (3 lines · Truncated)' : '7 pt Arial Bold (3 lines)',
    truncated: isTrunc
  };
}

export const Fips201PivTab: React.FC<Fips201PivTabProps> = ({ user }) => {
  const [subTab, setSubTab] = useState<'card_studio' | 'auth_matrix' | 'proofing_lifecycle' | 'oids_pki'>('card_studio');

  // Sub-tab 1: PIV Card Topography Designer (§4.1.4, Figures 4-1..4-8, Tables 4-1 & 4-2)
  const [cardFace, setCardFace] = useState<'front' | 'back'>('front');
  const [surname, setSurname] = useState<string>('SMITH-JONES');
  const [givenNames, setGivenNames] = useState<string>('SUSIE MARGARET');
  const [employeeAffiliation, setEmployeeAffiliation] = useState<'Employee' | 'Contractor' | 'Active Duty' | 'Civilian'>('Contractor');
  const [isForeignNational, setIsForeignNational] = useState<boolean>(false);
  const [foreignCountryAlpha3, setForeignCountryAlpha3] = useState<string>('SAU');
  const [isEmergencyResponder, setIsEmergencyResponder] = useState<boolean>(false);
  const [emergencyHeaderRole, setEmergencyHeaderRole] = useState<string>('Law Enforcement');
  const [agencyName, setAgencyName] = useState<string>('Department of Commerce');
  const [orgAbbrev, setOrgAbbrev] = useState<string>('NIST');
  const [cardValidityYears, setCardValidityYears] = useState<number>(6);
  const [includeDeprecatedMagstripe, setIncludeDeprecatedMagstripe] = useState<boolean>(false);
  const [includeDeprecatedBarcode, setIncludeDeprecatedBarcode] = useState<boolean>(false);
  const [issuerIdNumber, setIssuerIdNumber] = useState<string>('DOC001NIST10890');
  const [cardSerialNumber, setCardSerialNumber] = useState<string>('PIV-987654321-0');

  // Sub-tab 2: Authentication Assurance & PIN / Revocation Policy (§6, Tables 6-1..6-3, §4.3.1, §2.9.4)
  const [accessEnv, setAccessEnv] = useState<FipsAccessEnvironment>('remote_network');
  const [selectedMechanismId, setSelectedMechanismId] = useState<FipsAuthMechanismId>('PKI-AUTH');
  const [pinLength, setPinLength] = useState<number>(6);
  const [maxPinRetries, setMaxPinRetries] = useState<number>(6);
  const [revocationSlaHours, setRevocationSlaHours] = useState<number>(12);
  const [includeDeprecatedNaciExt, setIncludeDeprecatedNaciExt] = useState<boolean>(false);

  // Sub-tab 3: Section 2.7 IAL3 Two-Document Identity Proofing Validator
  const [primaryDocId, setPrimaryDocId] = useState<string>('us-passport');
  const [secondaryDocId, setSecondaryDocId] = useState<string>('real-id');
  const [tier1VettingAdjudicated, setTier1VettingAdjudicated] = useState<boolean>(true);
  const [fbiNchcCompleted, setFbiNchcCompleted] = useState<boolean>(true);
  const [separationOfDutiesEnforced, setSeparationOfDutiesEnforced] = useState<boolean>(true);
  const [biometricAgeYears, setBiometricAgeYears] = useState<number>(4);

  // AI Crosswalk & Firestore Audit State
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isEvaluatingAi, setIsEvaluatingAi] = useState<boolean>(false);
  const [copiedOid, setCopiedOid] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [savedAudits, setSavedAudits] = useState<Fips201AuditRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToFips201Audits(
      user.uid,
      (records) => setSavedAudits(records),
      (err) => console.warn('FIPS 201-3 audit sync handled:', err)
    );
    return () => unsubscribe();
  }, [user]);

  // FIPS 201-3 Zone 15F & Zone 18F Affiliation Color Precedence (§4.1.4.1 & Table 4-2):
  // Foreign National (Blue 'B') has strict precedence over Employee (White 'W') and Contractor (Green 'G')
  const affiliationVisual = useMemo(() => {
    if (isForeignNational) {
      return {
        code: 'B' as const,
        colorName: 'Blue (Foreign National Precedence · Pantone 630C)',
        zone15BgClass: 'bg-cyan-300 text-slate-950',
        codeTextClass: 'text-cyan-700 border-cyan-700',
        photoBorderClass: isEmergencyResponder ? 'border-red-600' : 'border-cyan-400'
      };
    }
    if (employeeAffiliation === 'Contractor') {
      return {
        code: 'G' as const,
        colorName: 'Green (Contractor · sRGB 203,255,203 · Pantone 359C)',
        zone15BgClass: 'bg-emerald-200 text-slate-950',
        codeTextClass: 'text-emerald-700 border-emerald-700',
        photoBorderClass: isEmergencyResponder ? 'border-red-600' : 'border-emerald-500'
      };
    }
    return {
      code: 'W' as const,
      colorName: 'White (Gov Employee · Absence of Printing)',
      zone15BgClass: 'bg-white text-slate-950 border-y border-slate-300',
      codeTextClass: 'text-slate-900 border-slate-900',
      photoBorderClass: isEmergencyResponder ? 'border-red-600' : 'border-slate-400'
    };
  }, [isForeignNational, employeeAffiliation, isEmergencyResponder]);

  const formattedName = useMemo(() => formatZone2FName(surname, givenNames), [surname, givenNames]);

  const issueAndExpiryDates = useMemo(() => {
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const now = new Date(2026, 1, 7); // 2026FEB07 canonical example
    const expYear = now.getFullYear() + cardValidityYears;
    const mmm = months[now.getMonth()];
    return {
      zone13Issued: `${now.getFullYear()}${mmm}07`,
      zone14Expires: `${expYear}${mmm}06`,
      zone19Large: `${mmm}${expYear}`
    };
  }, [cardValidityYears]);

  const selectedMechanism = useMemo(() => {
    return (
      FIPS_201_AUTH_MECHANISMS.find((m) => m.id === selectedMechanismId) ||
      FIPS_201_AUTH_MECHANISMS[0]
    );
  }, [selectedMechanismId]);

  // Section 2.7 Identity Proofing Validation
  const proofingValidation = useMemo(() => {
    const primary = FIPS_201_IDENTITY_DOCS.find((d) => d.id === primaryDocId) || FIPS_201_IDENTITY_DOCS[0];
    const secondary = FIPS_201_IDENTITY_DOCS.find((d) => d.id === secondaryDocId) || FIPS_201_IDENTITY_DOCS[1];
    const issues: string[] = [];

    if (primary.evidenceTier !== 'Strong') {
      issues.push('§2.7 Violation: Primary identity source document SHALL meet SP 800-63A Strong evidence requirements.');
    }
    if (primary.docTypeGroup === secondary.docTypeGroup) {
      issues.push('§2.7 Footnote 9 Violation: Secondary identity source document SHALL NOT be of the same type as the primary document.');
    }
    if (!fbiNchcCompleted) {
      issues.push('§2.1 / §2.2 Violation: FBI National Criminal History Check (NCHC) fingerprint adjudication SHALL complete prior to PIV issuance.');
    }
    if (!separationOfDutiesEnforced) {
      issues.push('§2.1 / §2.7 Violation: Separation of duties required — no single official may proof and issue a PIV Card alone.');
    }
    if (biometricAgeYears > 12) {
      issues.push('§2.6 / §2.9.1 Violation: Biometric enrollment records SHALL be valid for a maximum of 12 years.');
    }

    return {
      valid: issues.length === 0,
      primary,
      secondary,
      interimIssuanceWarning: !tier1VettingAdjudicated && fbiNchcCompleted,
      issues
    };
  }, [primaryDocId, secondaryDocId, tier1VettingAdjudicated, fbiNchcCompleted, separationOfDutiesEnforced, biometricAgeYears]);

  // Comprehensive FIPS 201-3 Normative Conformance Evaluator
  const conformanceSummary = useMemo(() => {
    const findings: string[] = [];
    let score = 100;

    if (cardValidityYears > 6) {
      findings.push(`§2.8 Violation: PIV Card validity (${cardValidityYears} yrs) exceeds 6-year maximum.`);
      score -= 25;
    }
    if (pinLength < 6) {
      findings.push(`§4.3.1 Violation: Cardholder PIN length (${pinLength} digits) is below 6-digit minimum.`);
      score -= 20;
    }
    if (maxPinRetries > 10) {
      findings.push(`§2.9.3 / §4.3.1 Violation: Consecutive PIN/OCC retry limit (${maxPinRetries}) exceeds 10-attempt cap.`);
      score -= 15;
    }
    if (revocationSlaHours > 18) {
      findings.push(`§2.9.1 / §2.9.4 Violation: Lost/terminated card revocation SLA (${revocationSlaHours}h) exceeds mandatory 18-hour limit.`);
      score -= 20;
    }
    if (selectedMechanism.status === 'REMOVED') {
      findings.push(`§1.3.4 / §6.2.5 Blocker: ${selectedMechanism.id} has been REMOVED in FIPS 201-3 and SHALL NOT be used.`);
      score -= 40;
    } else if (selectedMechanism.status === 'DEPRECATED') {
      findings.push(`§1.3.4 Warning: ${selectedMechanism.id} is DEPRECATED in FIPS 201-3 and SHOULD be phased out.`);
      score -= 15;
    }
    if (
      accessEnv === 'remote_network' &&
      selectedMechanism.id !== 'PKI-AUTH' &&
      selectedMechanism.id !== 'PKI-CAK'
    ) {
      findings.push(`§6.3.2 Table 6-2 Mismatch: Only PKI-AUTH (AAL3) and PKI-CAK (AAL1) are defined for direct remote/network logical access.`);
      score -= 20;
    }
    if (includeDeprecatedMagstripe || includeDeprecatedBarcode || includeDeprecatedNaciExt) {
      findings.push('§4.1.4 / §B.2 Deprecation: Card includes deprecated Magnetic Stripe, Barcode, or id-piv-NACI extension.');
      score -= 10;
    }
    if (!proofingValidation.valid) {
      findings.push(...proofingValidation.issues);
      score -= 25;
    }

    const clampedScore = Math.max(0, score);
    const hasDeprecated =
      includeDeprecatedMagstripe ||
      includeDeprecatedBarcode ||
      includeDeprecatedNaciExt ||
      selectedMechanism.status === 'DEPRECATED';

    return {
      score: clampedScore,
      conformant:
        cardValidityYears <= 6 &&
        pinLength >= 6 &&
        maxPinRetries <= 10 &&
        revocationSlaHours <= 18 &&
        selectedMechanism.status !== 'REMOVED' &&
        proofingValidation.valid &&
        !(accessEnv === 'remote_network' && selectedMechanism.id !== 'PKI-AUTH' && selectedMechanism.id !== 'PKI-CAK'),
      hasDeprecated,
      findings
    };
  }, [
    cardValidityYears,
    pinLength,
    maxPinRetries,
    revocationSlaHours,
    selectedMechanism,
    accessEnv,
    includeDeprecatedMagstripe,
    includeDeprecatedBarcode,
    includeDeprecatedNaciExt,
    proofingValidation
  ]);

  const handleRunAiCrosswalk = async () => {
    setIsEvaluatingAi(true);
    const report = await evaluateFips201Conformance({
      agencyName,
      affiliationCode: affiliationVisual.code,
      selectedMechanism: selectedMechanism.id,
      accessEnvironment: accessEnv,
      cardValidityYears,
      pinLength,
      maxPinRetries,
      revocationSlaHours,
      hasDeprecatedFeatures: conformanceSummary.hasDeprecated,
      findings: conformanceSummary.findings
    });
    setAiReport(report);
    setIsEvaluatingAi(false);
  };

  const handleSaveConformanceAudit = async () => {
    if (!user) {
      setSaveNotice('Initializing Firebase session — retry shortly.');
      return;
    }

    const payload: Omit<Fips201AuditRecord, 'id'> = {
      agencyName: agencyName.trim() || 'Federal / Sovereign Entity',
      cardholderFormattedName: formattedName.lines.join(' '),
      affiliationCode: affiliationVisual.code,
      selectedMechanism: selectedMechanism.id,
      accessEnvironment: accessEnv,
      cardValidityYears,
      pinLength,
      maxPinRetries,
      revocationSlaHours,
      hasDeprecatedFeatures: conformanceSummary.hasDeprecated,
      conformanceStatus: conformanceSummary.conformant ? 'CONFORMANT' : 'NON_CONFORMANT',
      conformanceScore: conformanceSummary.score,
      aiCrosswalkReport: aiReport || undefined,
      createdAt: Date.now()
    };

    try {
      await saveFips201Audit(user.uid, payload);
      setSaveNotice('FIPS PUB 201-3 conformance audit logged to Cloud Firestore.');
      setTimeout(() => setSaveNotice(null), 3500);
    } catch (err) {
      console.error('Error saving FIPS 201-3 audit:', err);
      setSaveNotice('Failed to save conformance audit.');
    }
  };

  const handleCopyOid = (oid: string) => {
    navigator.clipboard.writeText(oid);
    setCopiedOid(oid);
    setTimeout(() => setCopiedOid(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top FIPS PUB 201-3 Banner & Conformance Scoreboard */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Fingerprint className="w-5 h-5 text-sky-400" />
              <h2 className="text-base font-bold text-white tracking-tight">
                NIST FIPS PUB 201-3 — Personal Identity Verification (PIV) &amp; HSPD-12 Studio
              </h2>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-sky-950/70 border border-sky-700/50 text-sky-300">
                Issued Jan 2022 · Supersedes FIPS 201-2 · FISMA Mandatory
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Normative engineering workbench for ISO 7810/7816/14443 PIV smart cards, SP 800-63-3 <code className="text-sky-300 font-mono">IAL3 / AAL3 / FAL</code> assurance, Derived PIV (<code className="text-emerald-300 font-mono">SP 800-157</code>), Appendix B ASN.1 OIDs, and KSA NCA ECC-2 ICAM crosswalks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 ${
                conformanceSummary.conformant
                  ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500/60 text-rose-300'
              }`}
            >
              {conformanceSummary.conformant ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertOctagon className="w-4 h-4 text-rose-400" />
              )}
              <span>
                FIPS 201-3: {conformanceSummary.score}/100 ({conformanceSummary.conformant ? 'CONFORMANT' : 'VIOLATION'})
              </span>
            </div>

            <button
              type="button"
              onClick={handleSaveConformanceAudit}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Log Audit</span>
            </button>
          </div>
        </div>

        {saveNotice && (
          <p className="text-xs font-mono text-emerald-400">{saveNotice}</p>
        )}

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-sovereign-800">
          <button
            type="button"
            onClick={() => setSubTab('card_studio')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              subTab === 'card_studio'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-sovereign-950 text-slate-400 hover:text-white border border-sovereign-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>1. PIV Card Topography (§4.1.4 · Figs 4-1..4-8)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('auth_matrix')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              subTab === 'auth_matrix'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-sovereign-950 text-slate-400 hover:text-white border border-sovereign-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>2. Auth Assurance &amp; Deprecations (§6 · Tables 6-1..6-3)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('proofing_lifecycle')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              subTab === 'proofing_lifecycle'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-sovereign-950 text-slate-400 hover:text-white border border-sovereign-800'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>3. IAL3 Proofing &amp; 18h Revocation (§2.7–§3.2)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('oids_pki')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              subTab === 'oids_pki'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-sovereign-950 text-slate-400 hover:text-white border border-sovereign-800'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>4. Appendix B OIDs, CHUID &amp; PKI (§4.2–§5)</span>
          </button>
        </div>
      </div>

      {/* Active Normative Violation / Warning Banner */}
      {conformanceSummary.findings.length > 0 && (
        <div className="bg-rose-950/25 border border-rose-700/50 rounded-2xl p-4 space-y-1.5 text-xs">
          <div className="font-bold text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Active FIPS PUB 201-3 Conformance Findings ({conformanceSummary.findings.length})</span>
          </div>
          <ul className="space-y-1 text-rose-200/90 font-mono text-[11px] pl-5 list-disc">
            {conformanceSummary.findings.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      {/* SUB-TAB 1: Interactive PIV Card Visual Topography Designer (§4.1.4) */}
      {subTab === 'card_studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Live ISO 7810 ID-1 PIV Card Front/Back Blueprint */}
          <div className="lg:col-span-5 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl flex flex-col items-center justify-between space-y-4">
            <div className="w-full flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                ISO 7810 ID-1 Visual Card Topography ({cardFace === 'front' ? 'Front · Fig 4-1..4-5' : 'Back · Fig 4-6..4-8'})
              </span>
              <div className="flex items-center gap-1 bg-sovereign-950 p-1 rounded-xl border border-sovereign-800">
                <button
                  type="button"
                  onClick={() => setCardFace('front')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    cardFace === 'front' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setCardFace('back')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    cardFace === 'back' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Back
                </button>
              </div>
            </div>

            {/* Physical White Card Body per §4.1.3 (sRGB 255,255,255, Portrait PIV Layout) */}
            {cardFace === 'front' ? (
              <div className="w-72 rounded-2xl bg-white text-slate-950 border-2 border-slate-300 shadow-2xl p-3.5 space-y-2.5 select-none">
                {/* Zone 9F Optional Header */}
                <div className="text-[10px] font-bold text-center tracking-wide border-b border-slate-200 pb-1">
                  {isEmergencyResponder ? emergencyHeaderRole : 'United States Government'}
                </div>

                {/* Upper Row: Zone 1F Photo (Left) + Zone 19F / 20F / 8F / 10F / 13F / 14F (Right) */}
                <div className="grid grid-cols-12 gap-2.5 items-start">
                  {/* Zone 1F Frontal Photograph + Zone 16F Optional Border */}
                  <div
                    className={`col-span-6 aspect-[3/4] rounded bg-slate-200 border-4 ${affiliationVisual.photoBorderClass} flex flex-col items-center justify-end p-2 relative overflow-hidden`}
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-500 mb-1" />
                    <div className="w-20 h-9 rounded-t-2xl bg-slate-600" />
                    <span className="absolute top-1 left-1 text-[8px] font-mono bg-white/80 px-1 rounded text-slate-700">
                      1F · 300dpi
                    </span>
                  </div>

                  {/* Right Metadata Column */}
                  <div className="col-span-6 space-y-1 text-left leading-tight">
                    {/* Zone 19F Large MMMYYYY */}
                    <div className="text-base font-black tracking-tight text-slate-950">
                      {issueAndExpiryDates.zone19Large}
                    </div>
                    {/* Zone 20F Org Abbreviation */}
                    {orgAbbrev && (
                      <div className="text-xs font-black text-slate-800">{orgAbbrev}</div>
                    )}

                    {/* Zone 8F Employee Affiliation */}
                    <div className="pt-0.5">
                      <div className="text-[8px] text-slate-500">Affiliation (8F)</div>
                      <div className="text-[10px] font-bold text-slate-950">{employeeAffiliation}</div>
                    </div>

                    {/* Zone 10F Agency / Org */}
                    <div>
                      <div className="text-[8px] text-slate-500">Agency/Department (10F)</div>
                      <div className="text-[10px] font-bold text-slate-950 leading-snug line-clamp-2">
                        {agencyName}
                      </div>
                    </div>

                    {/* Zone 13F & Zone 14F YYYYMMMDD */}
                    <div className="pt-0.5">
                      <div className="text-[8px] text-slate-500">Issued (13F)</div>
                      <div className="text-[9px] font-bold font-mono text-slate-900">
                        {issueAndExpiryDates.zone13Issued}
                      </div>
                      <div className="text-[8px] text-slate-500">Expires (14F)</div>
                      <div className="text-[9px] font-bold font-mono text-slate-950">
                        {issueAndExpiryDates.zone14Expires}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Zone 2F Name + Zone 15F Affiliation Color Bar + Zone 18F Circle Code */}
                <div
                  className={`px-2.5 py-1.5 rounded flex items-center justify-between gap-2 ${affiliationVisual.zone15BgClass}`}
                >
                  <div className="min-w-0 font-black text-[11px] leading-tight tracking-tight">
                    {formattedName.lines.map((line, i) => (
                      <div key={i} className="truncate">
                        {line}
                      </div>
                    ))}
                  </div>
                  {/* Zone 18F <= 5mm White Circle w/ B, W, or G */}
                  <div
                    className={`w-6 h-6 rounded-full bg-white border-2 flex items-center justify-center font-black text-xs shrink-0 ${affiliationVisual.codeTextClass}`}
                    title="Zone 18F Affiliation Color Code"
                  >
                    {affiliationVisual.code}
                  </div>
                </div>

                {/* Lower Area: Zone 7F ISO 7816 Contact Chip + Optional Zone 6F/5F */}
                <div className="grid grid-cols-12 gap-2 items-center py-2">
                  <div className="col-span-4 text-[8px] text-slate-500 leading-tight">
                    {includeDeprecatedBarcode ? (
                      <div className="p-1.5 bg-amber-100 border border-amber-500 rounded text-amber-900 font-mono text-[8px]">
                        6F PDF417 [DEPRECATED]
                      </div>
                    ) : (
                      <span>Zone 3F Sig / Optional</span>
                    )}
                  </div>

                  {/* Zone 7F ICC Contact Surface (No printing allowed!) */}
                  <div className="col-span-4 flex justify-center">
                    <div className="w-12 h-10 rounded-md bg-amber-400 border-2 border-amber-600 grid grid-cols-3 gap-0.5 p-1 shadow-inner">
                      <div className="bg-amber-300 rounded-xs" />
                      <div className="bg-amber-500 rounded-xs" />
                      <div className="bg-amber-300 rounded-xs" />
                      <div className="bg-amber-300 rounded-xs" />
                      <div className="bg-amber-500 rounded-xs" />
                      <div className="bg-amber-300 rounded-xs" />
                    </div>
                  </div>

                  <div className="col-span-4 text-right text-[8px] text-slate-600 font-mono">
                    <div>Zone 7F</div>
                    <div>ISO 7816</div>
                    <div>+ ISO 14443</div>
                  </div>
                </div>

                {/* Zone 12F Footer (Emergency Responder Red Banner or Foreign National ISO 3166 Alpha-3) */}
                {isEmergencyResponder ? (
                  <div className="bg-red-600 text-white text-[9px] font-bold text-center py-1 rounded">
                    Federal Emergency Response Official
                  </div>
                ) : isForeignNational ? (
                  <div className="bg-slate-100 text-slate-900 text-[9px] font-bold text-center py-0.5 rounded border border-slate-300">
                    Citizenship (12F ISO 3166): {foreignCountryAlpha3.toUpperCase()}
                  </div>
                ) : (
                  <div className="text-[8px] text-center text-slate-400 font-mono">
                    FIPS PUB 201-3 · Zone 21F/22F Tactile Ready
                  </div>
                )}
              </div>
            ) : (
              /* Back of PIV Card (Figures 4-6, 4-7, 4-8) */
              <div className="w-72 rounded-2xl bg-white text-slate-950 border-2 border-slate-300 shadow-2xl p-3.5 space-y-3 select-none min-h-[370px] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  {/* Optional Deprecated Zone 3B Magstripe */}
                  {includeDeprecatedMagstripe ? (
                    <div className="w-10 h-64 bg-slate-900 text-amber-300 text-[8px] font-mono p-1 flex items-center justify-center text-center rounded">
                      3B MAG [DEP]
                    </div>
                  ) : (
                    <div className="w-4 text-[8px] text-slate-400 font-mono">No 3B</div>
                  )}

                  {/* Center Back: Back of Contact Area + Zone 7B + Zone 4B */}
                  <div className="flex-1 space-y-2.5 text-left">
                    <div className="p-2 rounded border border-dashed border-amber-500 bg-amber-50 text-[8px] text-amber-900 text-center font-mono">
                      Back of Zone 7F ICC Contact Area (Manufacturer Restricted)
                    </div>

                    <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[8px] text-slate-700 leading-snug">
                      <strong className="block text-slate-900 mb-0.5">Zone 7B (18 U.S.C. § 499):</strong>
                      This credential is the property of the issuing Government authority. Counterfeiting, altering, or misusing violates applicable law.
                    </div>

                    <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[8px] text-slate-700 leading-snug">
                      <strong className="block text-slate-900 mb-0.5">Zone 4B Return Address:</strong>
                      Return to: Security &amp; ICAM Credentialing Office — Accredited SP 800-79 Facility.
                    </div>
                  </div>

                  {/* Right Outer Edge: Mandatory Zone 2B Issuer ID & Zone 1B Agency Serial Number */}
                  <div className="w-14 flex flex-col justify-between items-end text-right font-mono border-l border-slate-200 pl-1.5 h-64">
                    <div>
                      <div className="text-[7px] text-slate-400">2B Issuer</div>
                      <div className="text-[8px] font-bold text-slate-900 break-all">{issuerIdNumber}</div>
                    </div>
                    <div>
                      <div className="text-[7px] text-slate-400">1B Serial</div>
                      <div className="text-[8px] font-bold text-slate-900 break-all">{cardSerialNumber}</div>
                    </div>
                  </div>
                </div>

                <div className="text-[8px] text-center text-slate-500 font-mono border-t border-slate-200 pt-1.5">
                  Mandatory Back Zones: 1B (Serial) &amp; 2B (6+4+5 Issuer ID)
                </div>
              </div>
            )}

            <div className="w-full text-[11px] font-mono text-slate-400 bg-sovereign-950 p-3 rounded-xl border border-sovereign-800 space-y-1">
              <div>
                <strong className="text-slate-200">Zone 2F Typography:</strong> {formattedName.ptSizeLabel}
              </div>
              <div>
                <strong className="text-slate-200">Zone 15F/18F Rule:</strong> {affiliationVisual.colorName}
              </div>
            </div>
          </div>

          {/* Right: Card Personalization & Normative Zone Controls */}
          <div className="lg:col-span-7 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-sovereign-800 pb-3">
              <h3 className="text-sm font-bold text-white">
                Normative PIV Card Topography &amp; Table 4-1 / 4-2 Personalization Controls
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure cardholder attributes to test Table 4-1 ASCII name wrapping (`&gt;`), Foreign National color precedence, and 6-year maximum lifetime (§2.8).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Primary Identifier (Surname · Zone 2F):</label>
                <input
                  type="text"
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Secondary Identifier (Given Names · Zone 2F):</label>
                <input
                  type="text"
                  value={givenNames}
                  onChange={(e) => setGivenNames(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Zone 8F Affiliation:</label>
                <select
                  value={employeeAffiliation}
                  onChange={(e) =>
                    setEmployeeAffiliation(
                      e.target.value as 'Employee' | 'Contractor' | 'Active Duty' | 'Civilian'
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="Employee">Employee (White W)</option>
                  <option value="Contractor">Contractor (Green G)</option>
                  <option value="Active Duty">Active Duty (White W)</option>
                  <option value="Civilian">Civilian (White W)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Zone 10F Agency / Org:</label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Zone 20F Abbrev (12pt):</label>
                <input
                  type="text"
                  maxLength={8}
                  value={orgAbbrev}
                  onChange={(e) => setOrgAbbrev(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Precedence & Special Role Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={isForeignNational}
                    onChange={(e) => setIsForeignNational(e.target.checked)}
                    className="w-4 h-4 accent-cyan-500 rounded"
                  />
                  <span>Foreign National Precedence (Zone 15F Blue `B`)</span>
                </label>
                {isForeignNational && (
                  <input
                    type="text"
                    maxLength={7}
                    value={foreignCountryAlpha3}
                    onChange={(e) => setForeignCountryAlpha3(e.target.value)}
                    placeholder="ISO 3166 Alpha-3 (e.g., SAU, GBR)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-sovereign-900 border border-sovereign-700 text-cyan-300 font-mono text-xs"
                  />
                )}
              </div>

              <div className="p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={isEmergencyResponder}
                    onChange={(e) => setIsEmergencyResponder(e.target.checked)}
                    className="w-4 h-4 accent-rose-500 rounded"
                  />
                  <span>Emergency Response Official (Zone 12F Red Footer)</span>
                </label>
                {isEmergencyResponder && (
                  <input
                    type="text"
                    value={emergencyHeaderRole}
                    onChange={(e) => setEmergencyHeaderRole(e.target.value)}
                    placeholder="Zone 9F Role (e.g., Law Enforcement, ERT)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-sovereign-900 border border-sovereign-700 text-rose-300 font-mono text-xs"
                  />
                )}
              </div>
            </div>

            {/* Card Validity Slider (§2.8 <= 6 Years) & Back Zone Identifiers */}
            <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-300">PIV Card Validity Period (§2.8 Max 6 Years):</span>
                <span
                  className={`font-mono font-bold ${
                    cardValidityYears <= 6 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {cardValidityYears} Years {cardValidityYears > 6 ? '(EXCEEDS §2.8 LIMIT!)' : '(Conformant)'}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={cardValidityYears}
                onChange={(e) => setCardValidityYears(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Zone 2B Issuer ID (6 Dept + 4 Agency + 5 Facility):</label>
                <input
                  type="text"
                  maxLength={15}
                  value={issuerIdNumber}
                  onChange={(e) => setIssuerIdNumber(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Zone 1B Agency Card Serial Number:</label>
                <input
                  type="text"
                  value={cardSerialNumber}
                  onChange={(e) => setCardSerialNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white font-mono"
                />
              </div>
            </div>

            {/* Deprecated Physical Stock Linter Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1 border-t border-sovereign-800">
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={includeDeprecatedBarcode}
                  onChange={(e) => setIncludeDeprecatedBarcode(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Include Zone 6F/8B Barcode (Deprecated §4.1.4)</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={includeDeprecatedMagstripe}
                  onChange={(e) => setIncludeDeprecatedMagstripe(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Include Zone 3B Magnetic Stripe (Deprecated §4.1.4.4)</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: PIV Authentication Assurance Matrix & Deprecation Simulator (§6) */}
      {subTab === 'auth_matrix' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Environment & PIN/Revocation Policy Controls */}
            <div className="lg:col-span-5 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-sky-400" />
                Relying System Environment &amp; Activation Policy
              </h3>

              <div className="space-y-1.5 text-xs">
                <span className="font-semibold text-slate-300 block">Target Access Control Environment (§6.3):</span>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'remote_network', label: 'Remote / Network Logical Access (Table 6-2 · SP 800-63 AAL)' },
                    { id: 'physical_pacs', label: 'Physical Access Control PACS (Table 6-1 · SP 800-116)' },
                    { id: 'local_workstation', label: 'Local Co-Located Workstation Access (Table 6-3)' }
                  ].map((env) => (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => setAccessEnv(env.id as FipsAccessEnvironment)}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition ${
                        accessEnv === env.id
                          ? 'bg-sky-950/70 border-sky-400 text-white'
                          : 'bg-sovereign-950 border-sovereign-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {env.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* PIN Length, Retry Cap & 18h Revocation Sliders */}
              <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-3 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Cardholder PIN Length (§4.3.1 &gt;= 6 digits):</span>
                    <span className={`font-mono font-bold ${pinLength >= 6 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {pinLength} digits
                    </span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="10"
                    value={pinLength}
                    onChange={(e) => setPinLength(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Max Consecutive PIN / OCC Retries (&lt;= 10):</span>
                    <span className={`font-mono font-bold ${maxPinRetries <= 10 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {maxPinRetries} attempts
                    </span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="15"
                    value={maxPinRetries}
                    onChange={(e) => setMaxPinRetries(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Lost / Stolen Card Revocation SLA (&lt;= 18h):</span>
                    <span className={`font-mono font-bold ${revocationSlaHours <= 18 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {revocationSlaHours} hours
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="48"
                    value={revocationSlaHours}
                    onChange={(e) => setRevocationSlaHours(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleRunAiCrosswalk}
                disabled={isEvaluatingAi}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {isEvaluatingAi
                    ? 'Synthesizing FIPS 201-3 Crosswalk...'
                    : 'Generate AI FIPS 201-3 & KSA ICAM Crosswalk'}
                </span>
              </button>
            </div>

            {/* Right: Interactive Mechanism Selector Cards (Tables 6-1, 6-2, 6-3) */}
            <div className="lg:col-span-7 bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-sovereign-800 pb-2.5">
                <h3 className="text-sm font-bold text-white">
                  FIPS 201-3 Section 6 Authentication Mechanisms (Select to Inspect)
                </h3>
                <span className="text-[11px] font-mono text-slate-400">Tables 6-1, 6-2 &amp; 6-3</span>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {FIPS_201_AUTH_MECHANISMS.map((mech) => {
                  const isSelected = mech.id === selectedMechanism.id;
                  const statusBadge =
                    mech.status === 'NORMATIVE'
                      ? 'bg-emerald-950/70 border-emerald-700/50 text-emerald-300'
                      : mech.status === 'OPTIONAL'
                      ? 'bg-sky-950/70 border-sky-700/50 text-sky-300'
                      : mech.status === 'DEPRECATED'
                      ? 'bg-amber-950/70 border-amber-700/50 text-amber-300'
                      : 'bg-rose-950/80 border-rose-600/60 text-rose-300';

                  const assuranceForEnv =
                    accessEnv === 'physical_pacs'
                      ? mech.physicalAssurance
                      : accessEnv === 'remote_network'
                      ? mech.remoteNetworkAal
                      : mech.localWorkstationAssurance;

                  return (
                    <button
                      key={mech.id}
                      type="button"
                      onClick={() => setSelectedMechanismId(mech.id)}
                      className={`w-full p-3.5 rounded-xl border text-left transition space-y-2 ${
                        isSelected
                          ? 'bg-sovereign-850 border-sky-400 ring-1 ring-sky-500/30'
                          : 'bg-sovereign-950 border-sovereign-800 hover:border-sovereign-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-sky-400">{mech.id}</span>
                          <span className="text-xs font-bold text-white">{mech.name}</span>
                        </div>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${statusBadge}`}>
                          {mech.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="text-slate-300">
                          <span className="text-slate-500">Assurance:</span> {assuranceForEnv}
                        </div>
                        <div className="text-slate-400 truncate">
                          <span className="text-slate-500">Interface:</span> {mech.interfacesSupported}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 font-light leading-relaxed">{mech.notes}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {aiReport && (
            <div className="bg-sovereign-900 border border-purple-700/50 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-purple-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  AI FIPS PUB 201-3 Conformance &amp; Sovereign ICAM Crosswalk
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800/50 text-purple-300">
                  Gemini 2.5 Flash · SP 800-79 HITL
                </span>
              </div>
              <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
                {aiReport}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: Section 2.7 IAL3 Identity Proofing & Section 3.2 Lifecycle */}
      {subTab === 'proofing_lifecycle' && (
        <div className="space-y-5">
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Section 2.7 IAL3 Two-Document Identity Proofing &amp; Background Vetting Gate
                </h3>
                <p className="text-xs text-slate-400">
                  Validates SP 800-63A IAL3 tailored proofing: 1 Strong primary document + 1 distinct-type secondary document (Footnote 9) + FBI NCHC / Tier 1 adjudication.
                </p>
              </div>
              <span
                className={`text-xs font-mono font-bold px-3 py-1 rounded-xl border ${
                  proofingValidation.valid
                    ? 'bg-emerald-950/70 border-emerald-600/50 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-600/50 text-rose-300'
                }`}
              >
                {proofingValidation.valid ? 'IAL3 PROOFING ELIGIBLE' : 'ISSUANCE BLOCKED'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">
                  Primary Identity Source Document (SHALL be Strong Evidence):
                </label>
                <select
                  value={primaryDocId}
                  onChange={(e) => setPrimaryDocId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
                >
                  {FIPS_201_IDENTITY_DOCS.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      [{doc.evidenceTier.toUpperCase()}] {doc.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">
                  Secondary Identity Source Document (SHALL NOT match Primary Type · Footnote 9):
                </label>
                <select
                  value={secondaryDocId}
                  onChange={(e) => setSecondaryDocId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500"
                >
                  {FIPS_201_IDENTITY_DOCS.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      [{doc.evidenceTier.toUpperCase()}] {doc.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fbiNchcCompleted}
                  onChange={(e) => setFbiNchcCompleted(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
                <span>FBI 10-Print NCHC Adjudicated (§2.2)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tier1VettingAdjudicated}
                  onChange={(e) => setTier1VettingAdjudicated(e.target.checked)}
                  className="w-4 h-4 accent-sky-500 rounded"
                />
                <span>Full Tier 1 Investigation Complete (§2.2)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={separationOfDutiesEnforced}
                  onChange={(e) => setSeparationOfDutiesEnforced(e.target.checked)}
                  className="w-4 h-4 accent-sky-500 rounded"
                />
                <span>Dual-Official Separation of Duties (§2.7)</span>
              </label>
            </div>

            <div className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-300">
                  PIV Enrollment Biometric Record Age (§2.6 Max 12 Years for Reissuance Reuse):
                </span>
                <span className={`font-mono font-bold ${biometricAgeYears <= 12 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {biometricAgeYears} years
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="16"
                value={biometricAgeYears}
                onChange={(e) => setBiometricAgeYears(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-sovereign-850 rounded-lg appearance-none cursor-pointer accent-sky-500"
              />
            </div>

            {proofingValidation.interimIssuanceWarning && (
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/50 text-xs text-amber-200">
                <strong>§2.1 / Appendix B.2 Note:</strong> FBI NCHC is complete while full Tier 1 investigation is still in progress. Issuance is conditionally permitted upon favorable initiation; track status in agency IDMS / Federation assertions rather than deprecated on-card <code className="font-mono">id-piv-NACI</code>.
              </div>
            )}
          </div>

          {/* 7 PIV Card Lifecycle Activities (Figure 3-2) */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Section 3.2 &amp; Figure 3-2 — Seven Normative PIV Lifecycle Activities
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {FIPS_201_LIFECYCLE_ACTIVITIES.map((act) => (
                <div
                  key={act.step}
                  className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-sky-400 font-bold">STEP 0{act.step}</span>
                    <span className="text-slate-400">{act.ref}</span>
                  </div>
                  <div className="font-bold text-white">{act.title}</div>
                  <p className="text-slate-400 font-light leading-relaxed text-[11px]">{act.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Appendix B Object Identifiers (OIDs), CHUID & PKI Architecture */}
      {subTab === 'oids_pki' && (
        <div className="space-y-5">
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Appendix B — PIV ASN.1 Object Identifiers (Tables B-1, B-2, B-3 &amp; B.2)
                </h3>
                <p className="text-xs text-slate-400">
                  Normative X.509 SAN, CMS eContent, and Extended Key Usage OIDs under arc <code className="text-sky-300 font-mono">2.16.840.1.101.3.6.*</code>.
                </p>
              </div>

              <label className="flex items-center gap-2 text-xs text-amber-300 font-mono cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDeprecatedNaciExt}
                  onChange={(e) => setIncludeDeprecatedNaciExt(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>Assert Deprecated id-piv-NACI (Test Linter)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {FIPS_201_OIDS.map((item) => (
                <div
                  key={item.oid}
                  className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-sky-400">{item.idName}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                        item.status === 'ACTIVE'
                          ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                          : 'bg-amber-950/60 border-amber-700/50 text-amber-300'
                      }`}
                    >
                      {item.tableRef} · {item.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-sovereign-900 px-2.5 py-1.5 rounded-lg border border-sovereign-800 font-mono text-[11px] text-slate-200">
                    <span>{item.oid}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyOid(item.oid)}
                      className="text-sky-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedOid === item.oid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400 font-light leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5.5.1 Privacy Guardrail Notice */}
          <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 text-xs text-slate-300 space-y-1.5">
            <div className="font-bold text-amber-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Section 4.2.2 &amp; Section 5.5.1 Cryptographic &amp; Directory Privacy Rules
            </div>
            <p className="text-slate-400 leading-relaxed">
              1. <strong>FIPS 140 Validation (§4.2.2):</strong> On-card cryptographic modules SHALL be validated to FIPS 140 Level 2 overall with Level 3 physical security protecting private keys.<br />
              2. <strong>No Public SAN Distribution (§5.5.1):</strong> PIV authentication and card authentication certificates containing <code className="text-sky-300 font-mono">pivFASC-N</code> or <code className="text-sky-300 font-mono">card UUID</code> in the SAN extension SHALL NOT be distributed publicly on the internet; OCSP responders (§5.5.2) SHALL update at least as frequently as CRLs.
            </p>
          </div>
        </div>
      )}

      {/* Saved Cloud Firestore FIPS 201-3 Conformance Audits */}
      {savedAudits.length > 0 && (
        <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              Cloud-Synced FIPS PUB 201-3 Conformance Audit History ({savedAudits.length})
            </h4>
            <span className="text-xs font-mono text-slate-400">Cloud Firestore</span>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {savedAudits.map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-white font-bold">{rec.agencyName}</strong>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sovereign-900 border border-sovereign-700 text-sky-300">
                      {rec.selectedMechanism} · {rec.accessEnvironment}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                        rec.conformanceStatus === 'CONFORMANT'
                          ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-700/50 text-rose-300'
                      }`}
                    >
                      {rec.conformanceStatus} ({rec.conformanceScore}/100)
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    Cardholder: {rec.cardholderFormattedName} [{rec.affiliationCode}] · Life: {rec.cardValidityYears}y · PIN: {rec.pinLength}d/{rec.maxPinRetries}x · Revoke: {rec.revocationSlaHours}h
                  </p>
                </div>

                {rec.id && (
                  <button
                    type="button"
                    onClick={() => user && deleteFips201Audit(user.uid, rec.id!)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition self-end sm:self-center"
                    title="Delete FIPS 201-3 audit"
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
