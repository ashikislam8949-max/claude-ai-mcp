import React, { useState } from 'react';
import { ChakraData, ChakraId } from '../types';
import { CHAKRAS } from '../constants';
import { askChakraCoach } from '../services/geminiService';
import { Sparkles, Eye, RefreshCw, Feather, Moon } from 'lucide-react';

interface ChakraOracleProps {
  onSelectChakra: (chakra: ChakraData) => void;
  currentScores: Record<ChakraId, number>;
}

interface OracleCard {
  chakra: ChakraData;
  archetype: string;
  theme: string;
  revelation: string;
  shadowInquiry: string;
  gemstoneAlly: string;
}

export const ChakraOracle: React.FC<ChakraOracleProps> = ({
  onSelectChakra,
  currentScores
}) => {
  const [card, setCard] = useState<OracleCard | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const archetypes: Record<ChakraId, { name: string; theme: string }> = {
    root: { name: 'The Ancient Mountain', theme: 'Unshakable Sanctuary & Ancestral Grounding' },
    sacral: { name: 'The River Dancer', theme: 'Sensory Wonder, Passion & Emotional Fluidity' },
    solar: { name: 'The Golden Alchemist', theme: 'Inner Fire, Sovereign Courage & Transformation' },
    heart: { name: 'The Emerald Healer', theme: 'Boundless Grace, Unconditional Compassion & Forgiveness' },
    throat: { name: 'The Sacred Orator', theme: 'Authentic Resonance, Sacred Truth & Creative Song' },
    thirdeye: { name: 'The Mystic Seer', theme: 'Intuitive Vision, Lucid Knowing & Astral Clarity' },
    crown: { name: 'The Cosmic Weaver', theme: 'Infinite Stillness, Unity Consciousness & Transcendence' }
  };

  const drawCard = async () => {
    setIsDrawing(true);
    setIsFlipped(false);

    // Pick chakra intuitively based on lowest score or random sync
    const keys = Object.keys(currentScores) as ChakraId[];
    const sortedByNeed = [...keys].sort((a, b) => currentScores[a] - currentScores[b]);
    const chosenId = Math.random() > 0.4 ? sortedByNeed[0] : keys[Math.floor(Math.random() * keys.length)];
    const targetChakra = CHAKRAS.find((c) => c.id === chosenId) || CHAKRAS[0];
    const archetypeInfo = archetypes[targetChakra.id];

    try {
      const prompt = `As a mystical Vedic Oracle, reveal a 2-paragraph intuitive reading for someone who drew the card '${archetypeInfo.name}' associated with ${targetChakra.name} (${targetChakra.sanskrit}).
Structure:
Paragraph 1: The Divine Blessing & Energetic Transmission.
Paragraph 2: The Shadow Inquiry (A profound reflective question to ask oneself today).
Keep tone poetic, sacred, and grounded.`;

      const aiText = await askChakraCoach(prompt, targetChakra.id, currentScores);
      const paragraphs = aiText.split('\n\n').filter((p) => p.trim().length > 0);

      setCard({
        chakra: targetChakra,
        archetype: archetypeInfo.name,
        theme: archetypeInfo.theme,
        revelation: paragraphs[0] || aiText,
        shadowInquiry: paragraphs[1] || 'Where in your life are you holding tension instead of trusting the cosmic flow?',
        gemstoneAlly: targetChakra.gemstones[0]
      });

      setIsFlipped(true);
    } catch (err) {
      console.error('Oracle pull error:', err);
    } finally {
      setIsDrawing(false);
    }
  };

  return (
    <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center relative overflow-hidden">
      <div className="flex items-center gap-2 mb-2">
        <Moon className="w-5 h-5 text-purple-400" />
        <h3 className="text-xl font-bold text-white tracking-tight">Daily Chakra Oracle</h3>
      </div>
      <p className="text-xs text-slate-400 max-w-md mb-6">
        Draw an archetypal energy card from the cosmic deck to reveal the subtle prana message waiting for your awareness today.
      </p>

      {/* Card Display Area */}
      {!card ? (
        <div className="my-4">
          <div className="w-64 h-96 rounded-3xl bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 border-2 border-purple-500/40 p-6 flex flex-col items-center justify-between shadow-[0_0_30px_rgba(168,85,247,0.25)] relative group">
            <div className="w-full flex justify-between text-purple-400/60 text-xs">
              <span>✦</span>
              <span>CHAK ORACLE</span>
              <span>✦</span>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-20 h-20 rounded-full border border-purple-400/30 flex items-center justify-center bg-purple-900/20 group-hover:scale-105 transition">
                <Eye className="w-8 h-8 text-purple-300 animate-pulse" />
              </div>
              <p className="text-xs font-serif text-slate-300 italic">
                "The quiet mind perceives all secrets."
              </p>
            </div>

            <button
              onClick={drawCard}
              disabled={isDrawing}
              className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-900/50 transition disabled:opacity-50"
            >
              {isDrawing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Channeling Oracle...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Draw Daily Card</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-xl my-2 flex flex-col items-center animate-fade-in">
          {/* Card Presentation */}
          <div
            className="w-full rounded-3xl p-6 sm:p-8 border shadow-2xl relative overflow-hidden text-left mb-4"
            style={{
              backgroundColor: '#0a0818',
              borderColor: `${card.chakra.color}60`,
              boxShadow: `0 0 35px ${card.chakra.color}30`
            }}
          >
            {/* Header info */}
            <div className="flex items-center justify-between border-b pb-4 mb-4" style={{ borderColor: `${card.chakra.color}30` }}>
              <div>
                <span
                  className="text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full border"
                  style={{
                    color: card.chakra.color,
                    borderColor: `${card.chakra.color}60`,
                    backgroundColor: `${card.chakra.color}15`
                  }}
                >
                  {card.chakra.name} • {card.chakra.sanskrit}
                </span>
                <h4 className="text-2xl font-serif font-black text-white mt-1.5">
                  {card.archetype}
                </h4>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono font-bold text-slate-300">
                  {card.chakra.frequency} Hz
                </span>
                <p className="text-[10px] text-slate-400">Tone Frequency</p>
              </div>
            </div>

            {/* Revelation & Shadow Inquiry */}
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Feather className="w-3.5 h-3.5" />
                  Divine Transmission
                </p>
                <div className="text-xs text-slate-200 leading-relaxed font-light whitespace-pre-wrap">
                  {card.revelation}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-800/30">
                <p className="text-[11px] font-bold text-purple-300 uppercase tracking-wider mb-1">
                  Shadow Inquiry for Today
                </p>
                <p className="text-xs italic text-slate-300 font-serif">
                  {card.shadowInquiry}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400 border-t border-slate-800/80">
                <span>
                  <strong className="text-slate-300">Crystal Ally:</strong> {card.gemstoneAlly}
                </span>
                <span>
                  <strong className="text-slate-300">Mantra:</strong> {card.chakra.mantra}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onSelectChakra(card.chakra)}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg"
            >
              <span>Align with {card.chakra.name}</span>
            </button>
            <button
              onClick={drawCard}
              disabled={isDrawing}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition"
            >
              Draw Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
