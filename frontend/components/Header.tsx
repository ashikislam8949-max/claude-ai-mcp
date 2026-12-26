import React from 'react';
import { ShieldCheck, Globe } from 'lucide-react';

interface HeaderProps {
  posturePct: number;
  isReady: boolean;
}

export const Header: React.FC<HeaderProps> = ({ posturePct, isReady }) => {
  return (
    <header className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400 font-black text-sm">
              NX
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              NOX Pro Lab &amp; IVUS Sovereign Governance OS
            </h1>
          </div>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-700/50 flex items-center gap-1">
            <Globe className="w-3 h-3" />
            noxprolab.com
          </span>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-sovereign-850 text-sky-300 border border-sovereign-700">
            ivus.app · MCP v1.1.4
          </span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-950/40 text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            WIF + ZDR Active
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          <span className="text-slate-200 font-medium">Star Bridge Company</span> (CR: 7052699050 · Partner ID: <code className="text-sky-300 font-mono">INb05jSOqI</code>) · 13 W3C-Verified OpenAI Partner Credentials · Google Cloud · AWS · Oracle Cloud · OpenAI
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 shadow-lg transition-all ${
            isReady
              ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 shadow-emerald-950/50'
              : 'bg-amber-950/80 border-amber-500/60 text-amber-300 shadow-amber-950/50'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${isReady ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>Posture: {posturePct}% {isReady ? '· Gov Ready' : '· Action Req'}</span>
        </div>
      </div>
    </header>
  );
};
