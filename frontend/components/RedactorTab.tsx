import React, { useState } from 'react';
import { redactSensitiveData } from '../services/redactorService';
import { ShieldCheck, Copy, Check, Sparkles, Terminal } from 'lucide-react';

export const RedactorTab: React.FC = () => {
  const defaultText = `Patient MRN: 882144 SSN 123-45-6789 National ID: 1098765432 key sk-abcdefghijklmnopqrstuvwxyz123456 Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.t-oNsn8bbS8q0 contact: compliance-officer@healthministry.gov.sa`;
  const [inputText, setInputText] = useState(defaultText);
  const [redactedResult, setRedactedResult] = useState(redactSensitiveData(defaultText));
  const [copied, setCopied] = useState(false);

  const handleRedact = () => {
    const res = redactSensitiveData(inputText);
    setRedactedResult(res);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(redactedResult.sanitizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetToFixture = () => {
    setInputText(defaultText);
    setRedactedResult(redactSensitiveData(defaultText));
  };

  return (
    <div className="space-y-4">
      {/* Input panel */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-400">
            Tool: <code className="font-mono text-sky-400 bg-sovereign-950 px-1.5 py-0.5 rounded border border-sovereign-800">redact_sensitive_identifiers</code>
          </span>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-950/40 text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            stored: false (in-memory execution only)
          </span>
        </div>

        <textarea
          rows={4}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="w-full text-xs font-mono p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 focus:outline-none focus:border-sky-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetToFixture}
            className="text-xs text-slate-400 hover:text-white underline underline-offset-4"
          >
            Reset to Plugin.json Case 3 Verification Fixture
          </button>
          <button
            type="button"
            onClick={handleRedact}
            className="text-xs font-bold px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white shadow-lg transition"
          >
            Redact Sensitive Identifiers
          </button>
        </div>
      </div>

      {/* Output card */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sovereign-800 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-white">
              Sanitized Output ({redactedResult.redactedCount} identifier{redactedResult.redactedCount === 1 ? '' : 's'} neutralized)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-emerald-400">stored: false · ok: true</span>
            <button
              onClick={copyToClipboard}
              className="px-3 py-1 rounded-lg bg-sovereign-850 hover:bg-sovereign-800 text-slate-300 text-xs font-mono flex items-center gap-1.5 border border-sovereign-700 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
          </div>
        </div>

        <pre className="text-xs font-mono p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 whitespace-pre-wrap overflow-x-auto leading-relaxed">
          {redactedResult.sanitizedText}
        </pre>

        {/* Categories breakdown chips */}
        <div className="flex flex-wrap gap-2 pt-1">
          {Object.entries(redactedResult.categories).length > 0 ? (
            Object.entries(redactedResult.categories).map(([cat, count]) => (
              <span
                key={cat}
                className="text-xs px-2.5 py-1 rounded-lg bg-sovereign-850 border border-sovereign-700 text-slate-200 flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>{cat}:</span>
                <strong className="text-sky-300 font-mono">{count}</strong>
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-500 italic">No sensitive identifiers matched in this text payload.</span>
          )}
        </div>
      </div>
    </div>
  );
};
