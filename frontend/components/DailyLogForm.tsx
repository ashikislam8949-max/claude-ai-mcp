import React, { useState } from 'react';
import { ChakraId, DailyLog } from '../types';
import { CHAKRAS } from '../constants';
import { Save, Sparkles, Check, Trash2, Calendar } from 'lucide-react';

interface DailyLogFormProps {
  currentScores: Record<ChakraId, number>;
  onSaveLog: (log: Omit<DailyLog, 'id'>) => Promise<void>;
  logs: DailyLog[];
  onDeleteLog: (logId: string) => Promise<void>;
}

export const DailyLogForm: React.FC<DailyLogFormProps> = ({
  currentScores,
  onSaveLog,
  logs,
  onDeleteLog
}) => {
  const [vitality, setVitality] = useState(8);
  const [mindfulnessMinutes, setMindfulnessMinutes] = useState(15);
  const [mood, setMood] = useState('Grounded & Luminous');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const todayStr = new Date().toISOString().slice(0, 10);
    const newLog: Omit<DailyLog, 'id'> = {
      date: todayStr,
      timestamp: Date.now(),
      overallVitality: vitality,
      chakras: { ...currentScores },
      mindfulnessMinutes,
      dominantMood: mood,
      notes: notes.trim() || 'Daily chakra alignment completed.'
    };

    try {
      await onSaveLog(newLog);
      setSavedSuccess(true);
      setNotes('');
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save log:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Daily Check-In Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-1 bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col justify-between space-y-4"
      >
        <div>
          <h4 className="text-base font-bold text-white flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Daily Energy Journal
          </h4>
          <p className="text-xs text-slate-400 mb-4">
            Record your daily alignment and sync with Cloud Firestore.
          </p>

          {/* Overall Vitality Slider */}
          <div className="space-y-1.5 mb-4">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-medium">Overall Vitality Score</span>
              <span className="font-mono font-bold text-purple-300">{vitality}/10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={vitality}
              onChange={(e) => setVitality(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          {/* Mindfulness Minutes */}
          <div className="space-y-1.5 mb-4">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-medium">Meditation / Sound Bath</span>
              <span className="font-mono font-bold text-purple-300">{mindfulnessMinutes} mins</span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              step="5"
              value={mindfulnessMinutes}
              onChange={(e) => setMindfulnessMinutes(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
          </div>

          {/* Dominant State Mood */}
          <div className="space-y-1 mb-4">
            <label className="text-xs font-medium text-slate-300">Energy State</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              className="w-full bg-cosmic-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            >
              <option value="Grounded & Luminous">Grounded & Luminous</option>
              <option value="Creative & Flowing">Creative & Flowing</option>
              <option value="Empowered & Motivated">Empowered & Motivated</option>
              <option value="Compassionate & Open">Compassionate & Open</option>
              <option value="Calm & Restful">Calm & Restful</option>
              <option value="Rebalancing & Seeking Rest">Rebalancing & Seeking Rest</option>
            </select>
          </div>

          {/* Intention / Notes */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Somatic Reflection / Gratitude</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Felt heart expansion during 639Hz frequency sound bath..."
              className="w-full bg-cosmic-950/80 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-purple-900/40 disabled:opacity-50"
        >
          {savedSuccess ? (
            <>
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Synced with Cloud Sanctuary</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Syncing...' : 'Save Daily Check-In'}</span>
            </>
          )}
        </button>
      </form>

      {/* Recent Cloud Synced Logs History */}
      <div className="lg:col-span-2 bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                Cloud Energy Journey
              </h4>
              <p className="text-xs text-slate-400">Stored privately in Firestore</p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {logs.length > 0 ? (
              logs.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-cosmic-950/60 border border-slate-800/80 flex items-start justify-between gap-4 hover:border-slate-700 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white font-mono">{item.date}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-800/40">
                        Vitality: {item.overallVitality}/10
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/40">
                        {item.mindfulnessMinutes} mins meditation
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 font-medium">
                      Mood: <span className="text-amber-300 font-light">{item.dominantMood}</span>
                    </p>
                    <p className="text-xs text-slate-400 italic">"{item.notes}"</p>
                  </div>

                  {item.id && (
                    <button
                      onClick={() => onDeleteLog(item.id!)}
                      className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/30 transition"
                      title="Delete entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500 space-y-2">
                <Sparkles className="w-8 h-8 mx-auto opacity-30 text-purple-400" />
                <p className="text-xs">Your energy logs will sync and appear here automatically.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
