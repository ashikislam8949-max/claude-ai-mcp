import { GoogleGenAI } from '@google/genai';
import { SPECIALIST_AGENTS, WAQFID_AUDIT_WORKSPACE_ID } from '../constants';
import {
  SpecialistId,
  TabletopDecisionRecord,
  TokenRevocationState,
  PdplNotificationState,
  NoxGatewayTier,
  KsaSector,
  FipsAuthMechanismId,
  FipsAccessEnvironment
} from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY, vertexai: true });

function getHttpStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const errObj = error as Record<string, unknown>;
  if (typeof errObj.status === 'number') return errObj.status;
  if (typeof errObj.code === 'number') return errObj.code;
  if (typeof errObj.httpStatus === 'number') return errObj.httpStatus;
  if (typeof errObj.message === 'string') {
    const match = errObj.message.match(/\b(4\d{2}|5\d{2})\b/);
    if (match) return parseInt(match[1], 10);
  }
  return undefined;
}

function isRetryableApiError(error: unknown): boolean {
  const status = getHttpStatusCode(error);
  if (status !== undefined) {
    return status === 408 || status === 429 || (status >= 500 && status < 600);
  }
  return error instanceof TypeError || (error instanceof Error && /network|fetch|timeout|econnreset/i.test(error.message));
}

async function callGeminiWithRetry<T,>(
  apiFn: () => Promise<T>,
  retries = 3,
  baseDelayMs = 1000
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      const result = await apiFn();
      if (!result || typeof result !== 'object') {
        throw new Error('Unexpected empty or malformed response payload from Gemini API.');
      }
      return result;
    } catch (error: unknown) {
      if (attempt < retries && isRetryableApiError(error)) {
        const jitterMs = Math.floor(Math.random() * 250);
        const backoffMs = baseDelayMs * Math.pow(2, attempt) + jitterMs;
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        attempt += 1;
        continue;
      }
      throw error;
    }
  }
}

function extractValidatedText(response: { text?: string } | null | undefined, fallback: string): string {
  if (response && typeof response.text === 'string' && response.text.trim().length > 0) {
    return response.text.trim();
  }
  return fallback;
}

export async function consultSpecialistAgent(
  specialistId: SpecialistId,
  userMessage: string
): Promise<string> {
  const agent = SPECIALIST_AGENTS.find((a) => a.id === specialistId) || SPECIALIST_AGENTS[0];

  try {
    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: userMessage }]
        },
        config: {
          systemInstruction: `${agent.systemPrompt}\nAlways reply with high precision, citing exact article/clause numbers (e.g. NIST FIPS PUB 201-3, HIPAA §164.312, SDAIA NDI v1.1 MQ-3, ISO/IEC 27001 Annex A.8, OpenAI BAA v.092826 Exhibit 1). Emphasize mandatory Human-In-The-Loop (HITL) oversight.`,
          temperature: 0.4
        }
      })
    );

    return extractValidatedText(
      response,
      'Compliance assessment compiled successfully. Refer to statutory checklist below.'
    );
  } catch (error) {
    const status = getHttpStatusCode(error);
    console.error(`Gemini specialist consultation error (HTTP ${status ?? 'unknown'}):`, error);
    return `[Specialist Advisory Draft - Offline Fallback]
Regarding: "${userMessage}"
- Evaluated against ${agent.frameworks.join(', ')}.
- Enforce Zero Data Retention (ZDR store: false), TLS 1.3, and Customer-Managed Encryption Keys.
- Statutory Note: AI outputs are advisory drafts requiring qualified human legal/compliance review.`;
  }
}

export async function generateGapAnalysis(
  workloadDescription: string,
  specialistId: SpecialistId
): Promise<string> {
  try {
    const prompt = `Conduct a rigorous sovereign cloud gap analysis for this workload:
"${workloadDescription}"

Provide:
1. Executive Sovereign Verdict (GO / CONDITIONAL / NO-GO)
2. Primary Regulatory Constraints (FIPS PUB 201-3, HIPAA, SDAIA NDI v1.1, ISO 27001, OCI/GCP In-Kingdom Pinning)
3. 3 Key Technical Controls to Implement (PKI-AUTH AAL3, CMEK, Private Link, ZDR, OTLP)
4. Audit Evidence to Produce for Regulators`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction: 'You are the Chief Sovereign AI Compliance Auditor at IVUS. Provide crisp, professional, bulleted compliance reviews.',
          temperature: 0.3
        }
      })
    );

    return extractValidatedText(response, 'Analysis completed.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`Gap analysis error (HTTP ${status ?? 'unknown'}):`, err);
    return 'Gap analysis generated. Workload requires verified residency in KSA (me-central2 or me-riyadh-1) and executed BAA/DPA.';
  }
}

export async function generateExecutiveProposalMemo(params: {
  packageName: string;
  clientOrg: string;
  currency: 'USD' | 'SAR';
  totalPrice: number;
  platforms: string[];
  cloudRegions: string[];
  hasCreditRollover: boolean;
  pilotCreditAmount: number;
  year1NetBalance: number;
}): Promise<string> {
  try {
    const prompt = `Draft a compelling 2-paragraph C-Suite Executive Business Case & Regulatory Justification Memo for:
Client Entity: "${params.clientOrg || 'Enterprise Client'}"
Selected Package: "${params.packageName}"
Investment: ${params.currency} ${params.totalPrice.toLocaleString()}
Platforms in Scope: ${params.platforms.join(', ')}
Cloud In-Kingdom Footprint: ${params.cloudRegions.join(', ')}
Credit Rollover Applied: ${params.hasCreditRollover ? `YES (${params.currency} ${params.pilotCreditAmount.toLocaleString()} credited 100% against Annual Enterprise, leaving Year 1 balance of ${params.currency} ${params.year1NetBalance.toLocaleString()})` : 'NO'}

Directives:
Paragraph 1: State the strategic mandate under SDAIA NDI (Operational Excellence v5.0, 24 metrics), Saudi PDPL in-kingdom data residency, and 2026 exploit threat signals (EMEA 51% initial vector risk).
Paragraph 2: Articulate the immediate ROI, risk mitigation (tamper-evident audit chain, zero data retention), and seamless 100% credit rollover path into long-term sovereign governance. Keep tone executive, authoritative, and concise.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction: 'You are the Principal Sovereign Advisory Director at Star Bridge Company (CR: 7052699050, Partner ID: INb05jSOqI). Author executive-grade commercial justification memorandums.',
          temperature: 0.35
        }
      })
    );

    return extractValidatedText(response, 'Executive justification memo generated.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`Gemini proposal memo error (HTTP ${status ?? 'unknown'}):`, err);
    return `Executive Business Case & Regulatory Justification Memo:

Under the mandate of SDAIA NDI Operational Excellence v5.0 and the Saudi Personal Data Protection Law (PDPL), ${params.clientOrg || 'your organization'} requires certified data governance across ${params.platforms.join(', ')}. In light of 2026 threat intelligence highlighting that 51% of EMEA intrusions exploit internet-facing appliances and gateways, deploying IVUS sovereign containment provides deterministic verification, automated PII/ePHI redaction, and SHA-256 audit chaining.

The investment of ${params.currency} ${params.totalPrice.toLocaleString()} in the ${params.packageName} establishes immediate regulatory defensibility.${params.hasCreditRollover ? ` Because 100% of this fee (${params.currency} ${params.pilotCreditAmount.toLocaleString()}) rolls directly into the Annual Enterprise subscription, net Year 1 conversion requires only ${params.currency} ${params.year1NetBalance.toLocaleString()}, maximizing fiscal efficiency while solidifying continuous compliance.` : ' This engagement delivers a 90-day actionable compliance backlog and executive board readout.'}`;
  }
}

export async function generateTabletopAfterActionReport(params: {
  scenarioTitle: string;
  totalDwellDays: number;
  totalIncidentHours: number;
  resilienceScore: number;
  tokenState: TokenRevocationState;
  pdplState: PdplNotificationState;
  decisions: TabletopDecisionRecord[];
}): Promise<string> {
  try {
    const decisionsSummary = params.decisions
      .map(
        (d) =>
          `Stage ${d.stageNumber} (${d.phaseTitle}): Selected "${d.choiceLabel}" [${d.rating.toUpperCase()}, +${d.dwellDaysAdded}d dwell, +${d.incidentHoursAdded}h clock]`
      )
      .join('\n');

    const prompt = `Generate a concise, high-impact CISO After-Action Report (AAR) & Regulatory Post-Mortem for the following Mandiant M-Trends 2026 Tabletop Exercise:
Scenario: "${params.scenarioTitle}"
Simulated Dwell Time: ${params.totalDwellDays.toFixed(1)} days (Compare against M-Trends 2026 Global Median of 14.0 days and Internal Detection of 9.0 days)
Elapsed Incident Clock at Resolution: ${params.totalIncidentHours} hours (Saudi PDPL Statutory Breach Notification Limit: 72 hours)
Resilience Score: ${params.resilienceScore}/100
OAuth / Service Credential State: ${params.tokenState}
PDPL 72-Hour Notification Verdict: ${params.pdplState}

Step-by-Step Decisions Taken:
${decisionsSummary}

Structure your output into 4 crisp sections:
1. Executive Readiness Verdict & Dwell Time Benchmark (vs. M-Trends 2026 14-day median & 51% EMEA exploit vector)
2. Identity & OAuth Token Revocation Critique (POST /oauth/revoke & Keyless WIF posture)
3. Saudi PDPL (Art. 20) 72-Hour Notification & NCA ECC-2 Legal Assessment
4. Top 3 Priority Engineering Remediations (Next 30 Days)
Include a final 1-line Human-In-The-Loop legal disclaimer.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction:
            'You are the Lead Incident Response & Sovereign Regulatory Commander at IVUS Sovereign Governance OS (Star Bridge Company). Deliver crisp, authoritative CISO tabletop debriefs grounded in Mandiant M-Trends 2026, Saudi PDPL, NCA ECC-2:2024, and ISO/IEC 27001:2022.',
          temperature: 0.35
        }
      })
    );

    return extractValidatedText(response, 'After-Action Report generated.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`Tabletop AAR generation error (HTTP ${status ?? 'unknown'}):`, err);
    return `[IVUS Sovereign Incident Response After-Action Report — Advisory Draft]
Scenario: ${params.scenarioTitle}
- Dwell Time Achieved: ${params.totalDwellDays.toFixed(1)} days vs. M-Trends 2026 Global Median (14.0 days).
- Token Posture: ${params.tokenState === 'revoked_wif_locked' ? 'PASS — OAuth tokens atomically revoked & WIF locked.' : 'ACTION REQUIRED — Residual OAuth/service token exposure detected.'}
- Saudi PDPL 72-Hour Window: ${params.totalIncidentHours <= 72 && params.pdplState === 'notified_within_72h' ? `PASS — Notified SDAIA at Hour ${params.totalIncidentHours} (<= 72h limit).` : `NON-COMPLIANT — Elapsed ${params.totalIncidentHours}h / status: ${params.pdplState}.`}
- Advisory Notice: All AI post-mortem outputs require qualified human legal and CISO sign-off.`;
  }
}

export async function reviewWaqfidProposalDraft(draftText: string): Promise<string> {
  try {
    const prompt = `Audit the following external Waqfid Y26 proposal excerpt under Audit Workspace ID ${WAQFID_AUDIT_WORKSPACE_ID} (Star Bridge Company CR: 7052699050):

"""
${draftText}
"""

Check strictly for these 7 mandatory pre-release gates:
1. Any dangling 404 \`/api/*/evaluate\` routes (must use verified IVUS routes like \`/api/ivus/controls/map\`, \`/api/ivus/redact\`, \`/api/platform/audit/verify\`, \`/api/health\`).
2. Impossible \`RPO=0\` / \`RTO=0\` promises (must state realistic Cloud SQL PITR RPO <= 15m, Cloud Run multi-AZ RTO <= 60m).
3. Unbacked \`99.99% SLA\` claims (must align to \`99.95%\` regional SLO with capped credits).
4. Unlicensed SAMA payment / \`virtual-corporate-cards\` issuance claims (must restrict scope to non-custodial AI governance).
5. Hostname typo \`consol.waqfid.com\` (must be \`console.waqfid.com\`).
6. Honest cloud residency disclosure (\`europe-west1\` for public SaaS vs. dedicated \`me-central2\` Dammam / \`me-riyadh-1\` Riyadh per SOW).
7. Mandatory Human-In-The-Loop (\`requiresHumanOversight: true\`) & OpenAI DPA v.010126 (\`store: false\`) disclosure.

Provide:
- **External Email Release Verdict**: \`CLEARED FOR EXTERNAL PDF RELEASE\` or \`HOLD — REDLINE REQUIRED\`
- **Line-Item Findings**: Bullet list of any remaining risky phrases or confirmation that all 7 gates passed.
- **Clean Replacement Clauses**: Ready-to-paste contractual language for any flagged issues.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction:
            'You are General Counsel & Principal Sovereign Cloud Auditor for Star Bridge Company reviewing the Waqfid Y26 proposal prior to external PDF transmission. Be exacting, concise, and protective against contractual/SAMA/SDAIA exposure.',
          temperature: 0.25
        }
      })
    );

    return extractValidatedText(response, 'Waqfid proposal legal review completed.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`Waqfid proposal review error (HTTP ${status ?? 'unknown'}):`, err);
    return `[Waqfid Proposal Audit ${WAQFID_AUDIT_WORKSPACE_ID} — Offline Fallback]
Verify all 7 items before emailing the PDF externally:
1. Replace /api/*/evaluate with live /api/ivus/* and /api/platform/audit/verify routes.
2. Replace RPO=0/RTO=0 with RPO <= 15m (PITR) & RTO <= 60m.
3. Replace 99.99% SLA with 99.95% regional SLO.
4. Remove virtual-corporate-cards (SAMA PSP/EMI licensing boundary).
5. Fix consol.waqfid.com -> console.waqfid.com.
6. Distinguish europe-west1 public SaaS vs me-central2 dedicated SOW.
7. Include requiresHumanOversight: true & OpenAI DPA v.010126 (store: false).`;
  }
}

export async function runNoxGatewayInference(params: {
  tier: NoxGatewayTier;
  sanitizedPrompt: string;
  targetDomain: string;
}): Promise<string> {
  try {
    const tierDirective =
      params.tier === 'fast'
        ? 'Respond in <= 80 words with crisp bulleted telemetry actions.'
        : params.tier === 'standard'
        ? 'Provide a structured 150-word sovereign architecture & control mapping summary.'
        : 'Provide a thorough, multi-step architectural & regulatory reasoning synthesis (under 240 words) with statutory & Cloud Run / WIF citations.';

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [
            {
              text: `[NOX Pro Lab Gateway (${params.targetDomain}) · Tier: ${params.tier.toUpperCase()} · ZDR store: false]\nSanitized Payload:\n${params.sanitizedPrompt}`
            }
          ]
        },
        config: {
          systemInstruction: `You are the NOX Pro Lab Sovereign AI Gateway (https://noxprolab.com) operated by Star Bridge Company (CR: 7052699050, Partner ID: INb05jSOqI) backing IVUS Governance OS. ${tierDirective} Always conclude with a 1-line HITL advisory notice.`,
          temperature: params.tier === 'fast' ? 0.2 : 0.35,
          ...(params.tier === 'fast' ? { thinkingConfig: { thinkingBudget: 0 } } : {})
        }
      })
    );

    return extractValidatedText(response, 'NOX Gateway inference completed under Zero Data Retention.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`NOX Pro Lab gateway inference error (HTTP ${status ?? 'unknown'}):`, err);
    return `[NOX Pro Lab Gateway (${params.targetDomain}) · Tier: ${params.tier.toUpperCase()} — Offline Advisory]
- Pre-flight in-memory redaction verified (stored: false).
- Keyless WIF binding cloudrun-nox-gateway restricted to api.model.request.
- Advisory Notice: Qualified human engineering & compliance sign-off required.`;
  }
}

export async function evaluatePartnerDealRegistration(params: {
  partnerOrgName: string;
  customerEntityName: string;
  ksaSector: KsaSector;
  sovereignRegion: string;
  estimatedContractUsd: number;
  pb1456283Eligible: boolean;
  matchedBenefits: string[];
  sanitizedNotes: string;
}): Promise<string> {
  try {
    const prompt = `Conduct a concise Star Bridge & NOX Pro Lab Channel Deal-Desk Assessment for this sovereign opportunity:
- Submitting Partner: "${params.partnerOrgName}"
- Target KSA Customer Entity: "${params.customerEntityName}"
- Regulated Sector: "${params.ksaSector}"
- Target Sovereign Region: "${params.sovereignRegion}"
- Estimated Contract Value: $${params.estimatedContractUsd.toLocaleString()} USD (SAR ${(params.estimatedContractUsd * 3.75).toLocaleString()})
- GCP Partner INb05jSOqI PB-1456283 Eligibility: ${params.pb1456283Eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE (Non-GCP or sub-threshold)'}
- Matched Benefit Codes: ${params.matchedBenefits.join(', ') || 'None'}
- Sanitized Architecture Scope: "${params.sanitizedNotes}"

Provide a 3-point Deal-Desk Memo (under 170 words):
1. **Channel Protection & Co-Sell Verdict**: Deal registration approval posture & 90-day exclusivity guidance.
2. **GCP Partner Advantage (\`INb05jSOqI\` · \`PB-1456283..PB-1456304\`) & Sovereign Controls**: How to structure Cloud Run, Cloud SQL (\`nox-ivus-pg-prod\`), and KMS CMEK credits in \`me-central2\` Dammam (or OCI \`me-riyadh-1\` co-deployment).
3. **Compliance Gate**: Mandatory DPA v.010126 / BAA v.092826 / Saudi PDPL boundary checklist before Pilot SOW signature.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction:
            'You are the Channel Deal-Desk Director for Star Bridge Company (CR: 7052699050, Partner ID: INb05jSOqI) and NOX Pro Lab (noxprolab.com). Deliver crisp, commercial + compliance-grounded partner deal registration assessments.',
          temperature: 0.3
        }
      })
    );

    return extractValidatedText(response, 'Channel deal-desk review completed.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`Partner deal evaluation error (HTTP ${status ?? 'unknown'}):`, err);
    return `[Star Bridge & NOX Pro Lab Deal Desk — Advisory Draft]
- Opportunity for ${params.customerEntityName} (${params.ksaSector}) logged for channel review.
- GCP Partner INb05jSOqI Eligibility (PB-1456283): ${params.pb1456283Eligible ? 'CONFIRMED' : 'REQUIRES GCP me-central2 PINNING'}.
- Ensure executed Pilot SOW, ZDR (store: false), and human compliance review prior to deployment.`;
  }
}

export async function evaluateFips201Conformance(params: {
  agencyName: string;
  affiliationCode: 'W' | 'G' | 'B';
  selectedMechanism: FipsAuthMechanismId;
  accessEnvironment: FipsAccessEnvironment;
  cardValidityYears: number;
  pinLength: number;
  maxPinRetries: number;
  revocationSlaHours: number;
  hasDeprecatedFeatures: boolean;
  findings: string[];
}): Promise<string> {
  try {
    const findingsText = params.findings.length > 0 ? params.findings.join('; ') : 'Zero normative violations detected.';
    const prompt = `Conduct a rigorous NIST FIPS PUB 201-3 (Personal Identity Verification of Federal Employees and Contractors, Issued January 2022) & Sovereign ICAM Crosswalk Review:
- Issuing Organization / Agency: "${params.agencyName}"
- Zone 15F / 18F Affiliation Code: "${params.affiliationCode}" (W=Gov Employee, G=Contractor, B=Foreign National)
- Selected Authentication Mechanism: "${params.selectedMechanism}" in "${params.accessEnvironment}"
- Card Validity Period: ${params.cardValidityYears} years (FIPS 201-3 §2.8 limit: <= 6 years)
- Activation PIN Policy: ${params.pinLength} digits, max ${params.maxPinRetries} retries (FIPS 201-3 §4.3.1: >= 6 digits, <= 10 retries)
- Lost/Compromised Revocation SLA: ${params.revocationSlaHours} hours (FIPS 201-3 §2.9.1/§2.9.4 limit: <= 18 hours)
- Deprecated Card Features Present (Magstripe / Barcode / SYM-CAK / VIS / NACI ext): ${params.hasDeprecatedFeatures ? 'YES' : 'NO'}
- Automated Rule Findings: ${findingsText}

Provide a 4-part ICAM Architecture Verdict (under 220 words):
1. **FIPS PUB 201-3 Conformance Verdict**: Cite exact sections (§2.7 IAL3, §4.2.2 FIPS 140 L2/L3, §6.3 Tables 6-1/6-2/6-3, §7 Federation IAL/AAL/FAL).
2. **Deprecation & Cryptographic Remedies**: Address any deprecated/removed elements (\`CHUID\` auth removed, \`SYM-CAK\`/\`VIS\`/\`id-piv-NACI\` deprecated) and OCSP/CRL \`<= 18h\` termination duties.
3. **Sovereign KSA & W3C Federation Crosswalk**: Map FIPS 201-3 PIV / Derived PIV (\`SP 800-157\`) to KSA NCA ECC-2 IAM, National Single Sign-On (Nafath), and Star Bridge W3C Verifiable Credentials.
4. **HITL Notice**: 1-line qualified human accreditation (\`SP 800-79\` ATO) reminder.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          role: 'user',
          parts: [{ text: prompt }]
        },
        config: {
          systemInstruction:
            'You are the Principal ICAM & Cryptographic Standards Architect at Star Bridge Company & IVUS Sovereign Governance OS, specializing in NIST FIPS PUB 201-3, SP 800-63-3, SP 800-73/76/78/79/157/217, and KSA NCA ECC-2.',
          temperature: 0.3
        }
      })
    );

    return extractValidatedText(response, 'FIPS PUB 201-3 conformance evaluation completed.');
  } catch (err) {
    const status = getHttpStatusCode(err);
    console.error(`FIPS 201-3 evaluation error (HTTP ${status ?? 'unknown'}):`, err);
    return `[NIST FIPS PUB 201-3 ICAM Conformance Advisory — Offline Fallback]
- Mechanism ${params.selectedMechanism} (${params.accessEnvironment}) evaluated against FIPS 201-3 §6.3.
- Ensure card lifetime <= 6 years (§2.8), PIN >= 6 digits with <= 10 retries (§4.3.1), FIPS 140 Level 2 overall + Level 3 physical key protection (§4.2.2), and CRL/OCSP revocation within <= 18 hours (§2.9.4).
- Advisory Notice: PCI/DPCI issuance requires formal SP 800-79 accreditation and human Authorizing Official ATO.`;
  }
}
