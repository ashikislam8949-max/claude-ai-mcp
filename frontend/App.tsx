import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SpecialistsTab } from './components/SpecialistsTab';
import { ControlMapperTab } from './components/ControlMapperTab';
import { RedactorTab } from './components/RedactorTab';
import { WorkspaceNotesTab } from './components/WorkspaceNotesTab';
import { SovereignAuditTab } from './components/SovereignAuditTab';
import { ProductionRunbookTab } from './components/ProductionRunbookTab';
import { SdaiaReadinessTab } from './components/SdaiaReadinessTab';
import { PricingCalculatorTab } from './components/PricingCalculatorTab';
import { IncidentTabletopTab } from './components/IncidentTabletopTab';
import { WaqfidAuditTab } from './components/WaqfidAuditTab';
import { NoxProLabTab } from './components/NoxProLabTab';
import { VerifiableCredentialsTab } from './components/VerifiableCredentialsTab';
import { PartnerDealPortalTab } from './components/PartnerDealPortalTab';
import { initAuthSession } from './services/firebaseService';
import { User } from 'firebase/auth';
import {
  Users,
  Route,
  Shield,
  FileText,
  CloudCheck,
  Terminal,
  Award,
  DollarSign,
  ShieldAlert,
  FileCheck2,
  Cpu,
  BadgeCheck,
  Handshake,
  AlertTriangle
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<
    | 'credentials'
    | 'partner_portal'
    | 'noxprolab'
    | 'waqfid'
    | 'tabletop'
    | 'pricing'
    | 'sdaia'
    | 'specialists'
    | 'mapper'
    | 'redactor'
    | 'notes'
    | 'sovereign'
    | 'runbook'
  >('credentials');
  const [user, setUser] = useState<User | null>(null);
  const [posturePct, setPosturePct] = useState(100);
  const [isReady, setIsReady] = useState(true);

  // Initialize Firebase Auth session on startup
  useEffect(() => {
    const unsubscribe = initAuthSession((u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6 min-w-0">
      {/* Sovereign Header */}
      <Header posturePct={posturePct} isReady={isReady} />

      {/* Navigation Tabs */}
      <nav
        className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 border-b border-sovereign-800"
        role="tablist"
      >
        <button
          type="button"
          onClick={() => setActiveTab('credentials')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'credentials'
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-emerald-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <BadgeCheck className="w-3.5 h-3.5" />
          <span>W3C Credentials (13 OPN)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('partner_portal')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'partner_portal'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-sky-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          <span>Partner Deal Portal (PB-1456283)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('noxprolab')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'noxprolab'
              ? 'bg-cyan-600 border-cyan-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-cyan-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>NOX Pro Lab (noxprolab.com)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('waqfid')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'waqfid'
              ? 'bg-amber-600 border-amber-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-amber-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Waqfid Audit (f21f470f)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tabletop')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'tabletop'
              ? 'bg-rose-600 border-rose-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-rose-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>IR Tabletop Simulator</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pricing')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'pricing'
              ? 'bg-emerald-600 border-emerald-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5 text-emerald-300" />
          <span>Pricing &amp; Pilot Calculator</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sdaia')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'sdaia'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-amber-300" />
          <span>SDAIA NDI &amp; Threats</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('specialists')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'specialists'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>1. Specialist Agents (6)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('mapper')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'mapper'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Route className="w-3.5 h-3.5" />
          <span>2. Control Mapper</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('redactor')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'redactor'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>3. In-Memory Redactor</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'notes'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>4. Workspace Notes (OAuth)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sovereign')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'sovereign'
              ? 'bg-sky-600 border-sky-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-slate-400 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <CloudCheck className="w-3.5 h-3.5" />
          <span>5. Multi-Cloud &amp; Audit Chain</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('runbook')}
          className={`text-xs font-semibold px-3.5 py-2 rounded-xl border flex items-center gap-1.5 transition-all ${
            activeTab === 'runbook'
              ? 'bg-purple-600 border-purple-400 text-white shadow-lg'
              : 'bg-sovereign-900 border-sovereign-800 text-purple-300 hover:text-white hover:bg-sovereign-850'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>6. Production Runbook (cmd)</span>
        </button>
      </nav>

      {/* Main Tab Panels */}
      <main className="space-y-6">
        {activeTab === 'credentials' && <VerifiableCredentialsTab user={user} />}
        {activeTab === 'partner_portal' && <PartnerDealPortalTab user={user} />}
        {activeTab === 'noxprolab' && <NoxProLabTab user={user} />}
        {activeTab === 'waqfid' && <WaqfidAuditTab user={user} />}
        {activeTab === 'tabletop' && <IncidentTabletopTab user={user} />}
        {activeTab === 'pricing' && <PricingCalculatorTab user={user} />}
        {activeTab === 'sdaia' && (
          <SdaiaReadinessTab onLaunchTabletop={() => setActiveTab('tabletop')} />
        )}
        {activeTab === 'specialists' && <SpecialistsTab />}
        {activeTab === 'mapper' && <ControlMapperTab />}
        {activeTab === 'redactor' && <RedactorTab />}
        {activeTab === 'notes' && <WorkspaceNotesTab user={user} />}
        {activeTab === 'sovereign' && (
          <SovereignAuditTab
            onPostureChange={(pct, ready) => {
              setPosturePct(pct);
              setIsReady(ready);
            }}
          />
        )}
        {activeTab === 'runbook' && (
          <ProductionRunbookTab onOpenWaqfidAudit={() => setActiveTab('waqfid')} />
        )}
      </main>

      {/* Governance Footer Notice */}
      <footer className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 text-xs text-slate-400 space-y-2 shadow-xl">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-amber-400 font-bold">OpenAI BAA v.092826 (§1.2 &amp; §12) Boundary Notice: </strong>
            ChatGPT Plugins/Actions and Web Search are NOT Eligible Services for PHI. Submit only de-identified or synthetic inputs here; live ePHI requires executed BAAs with Modified Retention on eligible HIPAA API endpoints. Executed OpenAI DPA v.010126 (DocuSign C4AAE742-BF59-8870-8032-243E175A5140). All AI outputs across <code className="text-cyan-300 font-mono">noxprolab.com</code> and <code className="text-sky-300 font-mono">ivus.app</code> are advisory drafts requiring qualified human review.
          </div>
        </div>
      </footer>
    </div>
  );
}
