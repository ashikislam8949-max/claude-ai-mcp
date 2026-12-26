export type SpecialistId =
  | 'hipaa_clinical'
  | 'gov_regulatory'
  | 'cyber_isms'
  | 'cloud_engineering'
  | 'partner_legal'
  | 'orchestrator';

export interface SpecialistAgent {
  id: SpecialistId;
  title: string;
  focus: string;
  frameworks: string[];
  hitlRequired: boolean;
  avatarBg: string;
  systemPrompt: string;
}

export interface ComplianceControl {
  id: string;
  fw: string;
  title: string;
  ev: string;
  domain: string;
}

export interface RedactCategoryHit {
  category: string;
  count: number;
}

export interface RedactResult {
  sanitizedText: string;
  redactedCount: number;
  categories: Record<string, number>;
  stored: boolean;
}

export interface WorkspaceNote {
  id?: string;
  accountId: string;
  title: string;
  content: string;
  sourceUrl: string;
  createdAt: number;
  redactedCount?: number;
}

export interface AuditEvent {
  id: string;
  tenantId: string;
  action: string;
  detail: string;
  prevHash: string;
  entryHash: string;
  timestamp: string;
}

export interface SovereignPartner {
  name: string;
  badge: string;
  region: string;
  stack: string;
  verified: boolean;
}

export interface HealthProbeResponse {
  status: 'ok' | 'degraded' | 'error';
  revision: string;
  trafficPct: number;
  demoSeedMode: 'reviewer_only' | 'off' | 'active';
  ivusNotesBackend: 'memory' | 'postgres';
  ivusPilotBackend: 'memory' | 'postgres';
  ivusUsersBackend: 'memory' | 'postgres';
  timestamp: string;
  uptimeSeconds: number;
  portalViewsVerified: number;
}

export interface ChecklistTask {
  id: string;
  category: 'secrets' | 'gcp' | 'github' | 'waqfid' | 'seo';
  title: string;
  description: string;
  completed: boolean;
  critical: boolean;
}

export type NdmoDomain = 'DSI' | 'OD' | 'MCM' | 'RMD' | 'DQ' | 'DO';

export interface SdaiaOeMetric {
  id: string;
  domain: NdmoDomain;
  domainName: string;
  metricFocus: string;
  engineeringAction: string;
  weight: number;
  score: number;
  platform: 'GSB' | 'NDL' | 'CDL' | 'DMP' | 'NDC' | 'RDP' | 'ODP' | 'Tawakkalna';
}

export interface ThreatSignal {
  id: string;
  vector: string;
  statFigure: string;
  operationalRisk: string;
  defensePriority: string;
  threatLevel: 'Critical' | 'High' | 'Medium';
}

export interface RevenueOffer {
  id: string;
  title: string;
  targetBuyer: string;
  anchorUsd: string;
  anchorSar: string;
  duration: string;
  upsell: string;
}

export type CurrencyCode = 'USD' | 'SAR';

export interface CommercialQuote {
  id?: string;
  packageName: string;
  packageKey: string;
  currency: CurrencyCode;
  clientOrg: string;
  basePrice: number;
  addPlatformCost: number;
  addSeatsCost: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalWithVat: number;
  pilotCreditApplied: boolean;
  pilotCreditAmount: number;
  annualEnterpriseBase: number;
  year1NetEnterpriseBalance: number;
  platformsSelected: string[];
  cloudRegionsSelected: string[];
  auditorSeats: number;
  executiveMemo?: string;
  createdAt: number;
}

export type DecisionRating = 'optimal' | 'suboptimal' | 'critical_miss';

export type TokenRevocationState = 'exposed' | 'partial_reset' | 'revoked_wif_locked';

export type PdplNotificationState =
  | 'evaluating'
  | 'notified_within_72h'
  | 'delayed_past_72h'
  | 'unreported_violation';

export interface TabletopChoice {
  id: string;
  label: string;
  actionCommand: string;
  rating: DecisionRating;
  dwellDaysAdded: number;
  incidentHoursAdded: number;
  scoreDelta: number;
  tokenEffect?: TokenRevocationState;
  pdplEffect?: PdplNotificationState;
  rationale: string;
  mTrendsReference: string;
}

export interface TabletopStage {
  stageNumber: number;
  phaseTitle: string;
  focusPillar: 'Dwell Time Triage' | 'Token Revocation' | 'Recovery Isolation' | 'PDPL 72h Trigger';
  situationBrief: string;
  telemetrySnippet: string;
  choices: TabletopChoice[];
}

export interface TabletopScenario {
  id: string;
  title: string;
  subtitle: string;
  mTrendsVectorBadge: string;
  regionContext: string;
  initialExposureSummary: string;
  stages: TabletopStage[];
}

export interface TabletopDecisionRecord {
  stageNumber: number;
  phaseTitle: string;
  choiceId: string;
  choiceLabel: string;
  rating: DecisionRating;
  dwellDaysAdded: number;
  incidentHoursAdded: number;
  rationale: string;
}

export interface TabletopDrillRun {
  id?: string;
  scenarioId: string;
  scenarioTitle: string;
  totalDwellDays: number;
  totalIncidentHours: number;
  resilienceScore: number;
  tokenState: TokenRevocationState;
  pdplState: PdplNotificationState;
  decisions: TabletopDecisionRecord[];
  afterActionReport?: string;
  completedAt: number;
}

export interface WaqfidAuditItem {
  id: string;
  itemNumber: number;
  severity: 'BLOCKER' | 'REGULATORY' | 'CONTRACTUAL' | 'TYPO';
  category: string;
  title: string;
  originalDraftClaim: string;
  approvedRedline: string;
  regulatoryRisk: string;
  resolved: boolean;
}

export interface WaqfidAuditSignoff {
  id?: string;
  auditWorkspaceId: string;
  documentVersion: string;
  resolvedCount: number;
  totalCount: number;
  remainingFindingsCount: number;
  readyForExternalEmail: boolean;
  reviewerName: string;
  sanitizedExcerpt: string;
  aiLegalVerdict?: string;
  signedAt: number;
}

export type NoxGatewayTier = 'fast' | 'standard' | 'reasoning';

export interface NoxDomainSurface {
  id: string;
  domain: string;
  role: string;
  cloudRunService: string;
  region: string;
  tlsPosture: string;
  authBoundary: string;
  status: 'LIVE' | 'STAGING' | 'SOW_DEDICATED';
}

export interface NoxProLabSnapshot {
  id?: string;
  targetDomain: string;
  gatewayTier: NoxGatewayTier;
  wifScopeLocked: boolean;
  zdrEnforced: boolean;
  monthlySpendCapUsd: number;
  simulatedSpendUsd: number;
  httpStatusResult: number;
  redactedSecretsCount: number;
  gatewayAdvisoryNote?: string;
  createdAt: number;
}

export type CredentialCategory = 'openai_opn' | 'gcp_partner' | 'legal_dpa_baa';

export interface VerifiableCredentialRecord {
  id: string;
  urn: string;
  category: CredentialCategory;
  code: string;
  title: string;
  issuerName: string;
  issuerDid: string;
  subjectEntity: string;
  subjectDid: string;
  issuanceDate: string;
  expirationDate: string;
  autoRenewLeadDays: number;
  scopeSummary: string;
  claims: Record<string, string | boolean | number>;
  proofType: 'Ed25519Signature2020' | 'JsonWebSignature2020';
  verificationMethod: string;
  jwsSignatureFragment: string;
}

export interface CredentialAuditLog {
  id?: string;
  credentialId: string;
  credentialCode: string;
  canonicalSha256: string;
  daysUntilExpiry: number;
  alertStatus: 'HEALTHY' | 'RENEWAL_WINDOW' | 'URGENT_ACTION' | 'EXPIRED';
  verifiedAt: number;
}

export type KsaSector =
  | 'KSA Ministry / Government'
  | 'Healthcare & Clinical FHIR'
  | 'SAMA Banking & FinTech'
  | 'Waqf & Endowment Authority'
  | 'Energy & Critical Infrastructure';

export type PartnerChannelTier = 'Star Bridge Direct' | 'NoxProLab Co-Sell Partner' | 'Authorized KSA Reseller';

export interface GcpBenefitGrant {
  benefitId: string;
  title: string;
  allocationCapUsd: number;
  workloadRequirement: string;
}

export interface PartnerDealRegistration {
  id?: string;
  dealCode: string;
  partnerOrgName: string;
  partnerTier: PartnerChannelTier;
  partnerAccountTag: string;
  customerEntityName: string;
  ksaSector: KsaSector;
  sovereignRegion: 'me-central2 (Dammam, GCP)' | 'me-riyadh-1 (Riyadh, OCI)' | 'me-central-1 (UAE, AWS)';
  estimatedContractUsd: number;
  estimatedContractSar: number;
  requiresCmekAndPrivateLink: boolean;
  requiresHipaaOrPdplBoundary: boolean;
  pb1456283Eligible: boolean;
  matchedBenefitIds: string[];
  estimatedIncentiveCreditsUsd: number;
  protectionWindowDays: number;
  submittedAt: number;
  protectionExpiresAt: number;
  sanitizedArchitectureNotes: string;
  redactedSecretsCount: number;
  dealDeskVerdict?: string;
  status: 'PROTECTED' | 'PENDING_REVIEW' | 'EXTENDED';
}

// NIST FIPS PUB 201-3 (January 2022) PIV & HSPD-12 Types
export type FipsAffiliationColor = 'white' | 'green' | 'blue';

export type FipsAuthMechanismId =
  | 'PKI-AUTH'
  | 'PKI-CAK'
  | 'OCC-AUTH'
  | 'BIO-A'
  | 'BIO'
  | 'SM-AUTH'
  | 'SYM-CAK'
  | 'VIS'
  | 'CHUID-AUTH';

export type FipsAccessEnvironment = 'physical_pacs' | 'remote_network' | 'local_workstation';

export interface FipsAuthMechanismSpec {
  id: FipsAuthMechanismId;
  name: string;
  sectionRef: string;
  status: 'NORMATIVE' | 'OPTIONAL' | 'DEPRECATED' | 'REMOVED';
  physicalAssurance: string; // Table 6-1
  remoteNetworkAal: string; // Table 6-2
  localWorkstationAssurance: string; // Table 6-3
  interfacesSupported: string;
  requiresPinOrOccActivation: boolean;
  checksRevocationStatus: boolean;
  policyOid?: string;
  notes: string;
}

export interface FipsOidSpec {
  tableRef: 'Table B-1' | 'Table B-2' | 'Table B-3' | 'Appendix B.2';
  idName: string;
  oid: string;
  status: 'ACTIVE' | 'DEPRECATED';
  description: string;
}

export interface FipsIdentitySourceDoc {
  id: string;
  title: string;
  evidenceTier: 'Strong' | 'Fair';
  docTypeGroup: string; // Enforces Footnote 9 rule: secondary doc SHALL NOT be of same type as primary
}

export interface Fips201AuditRecord {
  id?: string;
  agencyName: string;
  cardholderFormattedName: string;
  affiliationCode: 'W' | 'G' | 'B';
  selectedMechanism: FipsAuthMechanismId;
  accessEnvironment: FipsAccessEnvironment;
  cardValidityYears: number;
  pinLength: number;
  maxPinRetries: number;
  revocationSlaHours: number;
  hasDeprecatedFeatures: boolean;
  conformanceStatus: 'CONFORMANT' | 'NON_CONFORMANT';
  conformanceScore: number;
  aiCrosswalkReport?: string;
  createdAt: number;
}
