import React, { useState } from 'react';
import { SPECIALIST_AGENTS } from '../constants';
import { SpecialistAgent, SpecialistId } from '../types';
import { consultSpecialistAgent } from '../services/geminiService';
import { Search, Bot, Sparkles, Send, UserCheck, ShieldAlert, X } from 'lucide-react';

export const SpecialistsTab: React.FC = () => {
  const [filter, setFilter] = useState('');
  const [activeConsultAgent, setActiveConsultAgent] = useState<SpecialistAgent | null>(null);
  const [consultQuery, setConsultQuery] = useState('');
  const [consultReply, setConsultReply] = useState<string | null>(null);
  const [isConsulting, setIsConsulting] = useState(false);

  const filtered = SPECIALIST_AGENTS.filter((s) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      s.id.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.focus.toLowerCase().includes(q) ||
      s.frameworks.some((f) => f.toLowerCase().includes(q))
    );
  });

  const handleStartConsult = (agent: SpecialistAgent) => {
    setActiveConsultAgent(agent);
    setConsultQuery(`Evaluate our cloud data pipeline under ${agent.frameworks[0]}`);
    setConsultReply(null);
  };

  const handleSendConsult = async () => {
    if (!activeConsultAgent || !consultQuery.trim() || isConsulting) return;
    setIsConsulting(true);
    setConsultReply(null);
    const answer = await consultSpecialistAgent(activeConsultAgent.id, consultQuery);
    setConsultReply(answer);
    setIsConsulting(false);
  };

  return (
    <div className="space-y-4">
      {/* Search and Tool descriptor */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-slate-400">
          Tool: <code className="font-mono text-sky-400 bg-sovereign-900 px-1.5 py-0.5 rounded border border-sovereign-800">list_specialist_agents</code> (read-only, zero OAuth requirement)
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by role or framework (HIPAA, SDAIA, ISO, OCI)..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-sovereign-900 border border-sovereign-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Grid of 6 Specialist Agents */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((s) => (
          <div
            key={s.id}
            className="bg-sovereign-900 border border-sovereign-800 hover:border-sovereign-700 rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all shadow-md group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40">
                  {s.id}
                </span>
                <span className="text-[10px] font-medium text-amber-400/90 flex items-center gap-1 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/40">
                  <UserCheck className="w-3 h-3" />
                  HITL Required
                </span>
              </div>

              <h3 className="text-sm font-bold text-white group-hover:text-sky-300 transition-colors">
                {s.title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-light">
                {s.focus}
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-sovereign-800/80">
              <div className="flex flex-wrap gap-1.5">
                {s.frameworks.map((f, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-sovereign-850 text-slate-300 border border-sovereign-750"
                  >
                    {f}
                  </span>
                ))}
              </div>

              <button
                onClick={() => handleStartConsult(s)}
                className="w-full py-2 rounded-xl bg-sovereign-850 hover:bg-sky-600 hover:text-white text-slate-200 border border-sovereign-700 text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <Bot className="w-3.5 h-3.5 text-sky-400 group-hover:text-white" />
                <span>Consult Specialist (Gemini 2.5)</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Specialist Consultation Drawer/Modal */}
      {activeConsultAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-sovereign-900 border border-sovereign-700 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-sovereign-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">{activeConsultAgent.title}</h3>
                  <p className="text-[11px] font-mono text-slate-400">ID: {activeConsultAgent.id}</p>
                </div>
              </div>
              <button
                onClick={() => setActiveConsultAgent(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-sovereign-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-xl text-amber-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <strong>Human-In-The-Loop Notice:</strong> All specialist opinions are advisory architectural drafts requiring qualified human legal, clinical, or security sign-off.
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Workload or Regulatory Query:</label>
                <textarea
                  rows={3}
                  value={consultQuery}
                  onChange={(e) => setConsultQuery(e.target.value)}
                  className="w-full p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-white focus:outline-none focus:border-sky-500 font-mono text-xs"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSendConsult}
                  disabled={isConsulting || !consultQuery.trim()}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl flex items-center gap-2 shadow disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isConsulting ? 'Evaluating with Gemini 2.5...' : 'Run Specialist Evaluation'}</span>
                </button>
              </div>

              {consultReply && (
                <div className="p-4 bg-sovereign-950 border border-sovereign-800 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sky-400">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span>Specialist Advisory Verdict</span>
                  </div>
                  <div className="whitespace-pre-wrap text-slate-200 leading-relaxed font-mono">
                    {consultReply}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
