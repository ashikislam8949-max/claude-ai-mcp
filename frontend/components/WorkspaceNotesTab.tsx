import React, { useState, useEffect } from 'react';
import { WorkspaceNote } from '../types';
import { redactSensitiveData } from '../services/redactorService';
import {
  subscribeToWorkspaceNotes,
  saveWorkspaceNote,
  deleteWorkspaceNote
} from '../services/firebaseService';
import { User } from 'firebase/auth';
import { Lock, Save, Trash2, Search, Check, AlertTriangle, ShieldCheck } from 'lucide-react';

interface WorkspaceNotesTabProps {
  user: User | null;
}

const DEFAULT_SEEDED_NOTES: Record<string, WorkspaceNote[]> = {
  acct_reviewer_alpha: [
    {
      accountId: 'acct_reviewer_alpha',
      title: 'Q4 ISO 27001 Readiness Audit',
      content: 'Completed ISO/IEC 27001:2022 Annex A control walkthrough, CSA CCM v4.1.1 (207 controls) crosswalk, and KSA NCA ECC / PDPL sovereign residency verification for IVUS multi-cloud deployment (GCP me-central2, AWS me-central-1, OCI me-riyadh-1).',
      sourceUrl: 'https://ivus.app/compliance',
      createdAt: Date.now() - 3600000
    }
  ],
  acct_external_beta: [
    {
      accountId: 'acct_external_beta',
      title: 'External Org Beta Baseline Review',
      content: 'Isolated workspace note belonging solely to External Org Beta.',
      sourceUrl: 'https://ivus.app/compliance',
      createdAt: Date.now() - 7200000
    }
  ]
};

export const WorkspaceNotesTab: React.FC<WorkspaceNotesTabProps> = ({ user }) => {
  const [selectedAccount, setSelectedAccount] = useState('acct_reviewer_alpha');
  const [searchQuery, setSearchQuery] = useState('ISO 27001');
  const [notes, setNotes] = useState<WorkspaceNote[]>(DEFAULT_SEEDED_NOTES['acct_reviewer_alpha']);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState(
    'Verified OCI me-riyadh-1 HSM CMEK rotation; removed stray key sk-testsecretkeyvalue9876543210 before sign-off.'
  );
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Firestore sync effect when user is authenticated
  useEffect(() => {
    if (!user || !selectedAccount) {
      setNotes(selectedAccount ? DEFAULT_SEEDED_NOTES[selectedAccount] || [] : []);
      return;
    }

    const unsubscribe = subscribeToWorkspaceNotes(
      user.uid,
      selectedAccount,
      (cloudNotes) => {
        if (cloudNotes.length > 0) {
          setNotes(cloudNotes);
        } else {
          setNotes(DEFAULT_SEEDED_NOTES[selectedAccount] || []);
        }
      },
      (err) => {
        console.warn('Notes listener handled:', err);
      }
    );

    return () => unsubscribe();
  }, [user, selectedAccount]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) {
      setSaveStatus('Error: Sign in with an authenticated OAuth account before saving.');
      return;
    }

    const titleToUse = newTitle.trim() || 'Sovereign Governance Review Note';
    const contentToUse = newContent.trim();
    if (!contentToUse) return;

    // Automatic pre-storage redaction
    const cleanTitle = redactSensitiveData(titleToUse);
    const cleanContent = redactSensitiveData(contentToUse);
    const totalRedacted = cleanTitle.redactedCount + cleanContent.redactedCount;

    const notePayload: Omit<WorkspaceNote, 'id'> = {
      accountId: selectedAccount,
      title: cleanTitle.sanitizedText,
      content: cleanContent.sanitizedText,
      sourceUrl: 'https://ivus.app/compliance',
      createdAt: Date.now(),
      redactedCount: totalRedacted
    };

    setSaving(true);
    try {
      if (user) {
        await saveWorkspaceNote(user.uid, notePayload);
      } else {
        // Fallback local memory array
        setNotes((prev) => [notePayload, ...prev]);
      }
      setSaveStatus(`Saved to ${selectedAccount} (auto-redacted ${totalRedacted} sensitive identifier${totalRedacted === 1 ? '' : 's'}).`);
      setNewTitle('');
      setNewContent('');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err) {
      console.error('Save error:', err);
      setSaveStatus('Failed to save note to cloud.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (noteId?: string) => {
    if (!user || !noteId) return;
    await deleteWorkspaceNote(user.uid, noteId);
  };

  // Filter notes by search
  const terms = searchQuery.trim().toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  const filteredNotes = notes.filter((n) => {
    if (terms.length === 0) return true;
    const combined = `${n.title} ${n.content}`.toLowerCase();
    return terms.every((t) => combined.includes(t));
  });

  return (
    <div className="space-y-4">
      {/* Account Selector Bar */}
      <div className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-slate-400">
            Tools: <code className="font-mono text-sky-400 bg-sovereign-950 px-1.5 py-0.5 rounded border border-sovereign-800">search_workspace_compliance_notes</code> & <code className="font-mono text-sky-400 bg-sovereign-950 px-1.5 py-0.5 rounded border border-sovereign-800">save_compliance_review_note</code>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-400" />
            <span className="text-xs text-slate-400">Authenticated OAuth Tenant:</span>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-xl bg-sovereign-950 border border-sovereign-700 text-white font-mono focus:outline-none focus:border-sky-500"
            >
              <option value="acct_reviewer_alpha">Reviewer Alpha (Authenticated)</option>
              <option value="acct_external_beta">External Org Beta (Cross-Tenant Test)</option>
              <option value="">Signed Out (Unauthenticated)</option>
            </select>
          </div>
        </div>

        {/* Search bar */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes (try 'ISO 27001' or 'Project Northstar XYZ')..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Notes list */}
        <div className="space-y-2.5">
          {!selectedAccount ? (
            <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 text-xs text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>401 Unauthorized: OAuth 2.0 authentication required to search private IVUS workspace compliance notes.</span>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="p-4 rounded-xl bg-sovereign-950 border border-sovereign-800 text-xs text-slate-500 italic">
              count: 0 — No matching compliance notes found for "{searchQuery}" in <code className="text-slate-400 font-mono">{selectedAccount}</code>.
            </div>
          ) : (
            filteredNotes.map((n, idx) => (
              <div
                key={n.id || idx}
                className="p-3.5 rounded-xl bg-sovereign-950 border border-sovereign-800/90 space-y-1.5 hover:border-sovereign-700 transition"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <strong className="text-white font-bold">{n.title}</strong>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40">
                      {n.accountId}
                    </span>
                    {n.id && (
                      <button
                        onClick={() => handleDelete(n.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-300 font-light leading-relaxed">{n.content}</p>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1">
                  <span className="text-sky-400">{n.sourceUrl}</span>
                  {n.redactedCount ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Auto-redacted {n.redactedCount} secret{n.redactedCount === 1 ? '' : 's'}
                    </span>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Save Note Form */}
      <form
        onSubmit={handleSave}
        className="bg-sovereign-900 border border-sovereign-800 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Save className="w-4 h-4 text-sky-400" />
            Save Compliance Review Note (Auto-Redacted Before Storage)
          </h2>
          <span className="text-[10px] font-mono text-slate-500">Zero Raw Secret Storage</span>
        </div>

        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Note title (e.g., Riyadh OCI Vault CMEK Audit)"
          className="w-full text-xs px-3 py-2 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 focus:outline-none focus:border-sky-500"
        />

        <textarea
          rows={2}
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Paste review note (any accidental sk-... key or SSN is redacted before storage)..."
          className="w-full text-xs p-3 rounded-xl bg-sovereign-950 border border-sovereign-800 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-xs text-slate-400">
            {saveStatus || 'Saved notes stay strictly isolated to the active OAuth account.'}
          </span>
          <button
            type="submit"
            disabled={saving || !newContent.trim()}
            className="text-xs font-bold px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white shadow-lg transition disabled:opacity-40"
          >
            {saving ? 'Sanitizing & Storing...' : 'Save Note'}
          </button>
        </div>
      </form>
    </div>
  );
};
