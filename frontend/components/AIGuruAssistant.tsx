import React, { useState } from 'react';
import { ChakraData, ChakraId } from '../types';
import { askChakraCoach, generateDailyChakraRitual } from '../services/geminiService';
import { Bot, Send, Sparkles, RefreshCw, Compass } from 'lucide-react';

interface AIGuruAssistantProps {
  chakra: ChakraData;
  currentScores: Record<ChakraId, number>;
}

export const AIGuruAssistant: React.FC<AIGuruAssistantProps> = ({
  chakra,
  currentScores
}) => {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text: `Namaste. I am your Chak Energy Coach. How is your energy flowing today? We can explore balancing rituals for your ${chakra.name}, unpack any physical tension, or tailor affirmations.`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ritual, setRitual] = useState<{
    title: string;
    morningAffirmation: string;
    microRitual: string;
    soundTherapyTip: string;
  } | null>(null);
  const [generatingRitual, setGeneratingRitual] = useState(false);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || input.trim();
    if (!textToSend || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: textToSend }]);
    setLoading(true);

    const reply = await askChakraCoach(textToSend, chakra.id, currentScores);
    setMessages((prev) => [...prev, { role: 'model', text: reply }]);
    setLoading(false);
  };

  const handleCreateRitual = async () => {
    setGeneratingRitual(true);
    const newRitual = await generateDailyChakraRitual(chakra.id);
    setRitual(newRitual);
    setGeneratingRitual(false);
  };

  return (
    <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-purple-900/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-purple-900/40">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Chak Guru • AI Vitality Guide
              <span className="text-[10px] font-mono font-medium text-amber-300 px-2 py-0.5 rounded bg-amber-950/50 border border-amber-800/40">
                Gemini 2.5 Flash
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Tuned to your current focus: <span className="text-purple-300 font-medium">{chakra.name} ({chakra.sanskrit})</span>
            </p>
          </div>
        </div>

        <button
          onClick={handleCreateRitual}
          disabled={generatingRitual}
          className="px-3.5 py-1.5 rounded-xl bg-purple-950/70 hover:bg-purple-900/80 text-purple-200 border border-purple-700/50 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{generatingRitual ? 'Channeling...' : 'Generate 2-Min Ritual'}</span>
        </button>
      </div>

      {/* Generated Ritual Card if present */}
      {ritual && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-indigo-950/40 to-slate-900/50 border border-purple-700/40 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-amber-300" />
              {ritual.title}
            </h4>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest">Somatic Prescription</span>
          </div>
          <p className="text-xs text-slate-200"><span className="font-semibold text-purple-300">Affirmation:</span> "{ritual.morningAffirmation}"</p>
          <p className="text-xs text-slate-200"><span className="font-semibold text-emerald-300">Micro-Habit:</span> {ritual.microRitual}</p>
          <p className="text-xs text-slate-200"><span className="font-semibold text-cyan-300">Sound Frequency:</span> {ritual.soundTherapyTip}</p>
        </div>
      )}

      {/* Message Chat Flow */}
      <div className="space-y-4 max-h-72 overflow-y-auto pr-2">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-purple-600 text-white rounded-br-none shadow-md'
                  : 'bg-cosmic-950/80 text-slate-200 border border-slate-800 rounded-bl-none shadow-sm whitespace-pre-wrap'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="p-3 bg-cosmic-950/80 rounded-2xl border border-slate-800 text-slate-400 text-xs flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-400" />
              <span>Chak Guru is meditating on your energy...</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[11px]">
        <button
          onClick={() => handleSend(`How can I unblock my ${chakra.name} when feeling fatigued or insecure?`)}
          className="px-3 py-1 rounded-full bg-slate-800/80 text-slate-300 hover:bg-purple-950 hover:text-purple-200 border border-slate-700 whitespace-nowrap transition"
        >
          Unblock {chakra.name}
        </button>
        <button
          onClick={() => handleSend('Give me 3 grounding foods and an evening crystal meditation.')}
          className="px-3 py-1 rounded-full bg-slate-800/80 text-slate-300 hover:bg-purple-950 hover:text-purple-200 border border-slate-700 whitespace-nowrap transition"
        >
          Dietary & Crystal Remedies
        </button>
        <button
          onClick={() => handleSend(`What yoga pose unlocks my ${chakra.name} fastest?`)}
          className="px-3 py-1 rounded-full bg-slate-800/80 text-slate-300 hover:bg-purple-950 hover:text-purple-200 border border-slate-700 whitespace-nowrap transition"
        >
          Quick Somatic Pose
        </button>
      </div>

      {/* Input box */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={`Ask about ${chakra.name}, somatic tension, or energy balance...`}
          className="flex-1 bg-cosmic-950/90 border border-purple-900/40 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
          className="p-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-xl transition shadow-md shadow-purple-900/40"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
