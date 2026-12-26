import React from 'react';
import { CHAKRAS } from '../constants';
import { ChakraData, ChakraId } from '../types';
import { SacredGeometryCanvas } from './SacredGeometryCanvas';
import { Sparkles, Activity } from 'lucide-react';

interface ChakraWheelProps {
  selectedChakra: ChakraData;
  onSelectChakra: (chakra: ChakraData) => void;
  scores?: Record<ChakraId, number>;
}

export const ChakraWheel: React.FC<ChakraWheelProps> = ({
  selectedChakra,
  onSelectChakra,
  scores
}) => {
  return (
    <div className="relative bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
      {/* Background ambient glow matching selected chakra */}
      <div
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full filter blur-3xl opacity-20 pointer-events-none transition-all duration-700"
        style={{ backgroundColor: selectedChakra.color }}
      />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full filter blur-3xl opacity-20 pointer-events-none transition-all duration-700"
        style={{ backgroundColor: selectedChakra.color }}
      />

      {/* Central Visual Body & Vortex Alignment Column */}
      <div className="flex-1 flex flex-col items-center justify-center relative w-full max-w-sm py-2">
        {/* Prana Energy Channel Line (Sushumna Nadi) */}
        <div className="absolute top-6 bottom-6 w-1 bg-gradient-to-b from-purple-500 via-emerald-400 to-red-500 rounded-full opacity-40 shadow-[0_0_15px_rgba(168,85,247,0.5)]" />

        {/* Chakras stacked from Crown (top) to Root (bottom) */}
        <div className="flex flex-col-reverse items-center justify-between gap-3 relative z-10 w-full">
          {CHAKRAS.map((chakra, idx) => {
            const isSelected = selectedChakra.id === chakra.id;
            const score = scores ? scores[chakra.id] : undefined;

            return (
              <button
                key={chakra.id}
                onClick={() => onSelectChakra(chakra)}
                className={`group w-full max-w-xs flex items-center justify-between px-4 py-2.5 rounded-2xl transition-all duration-300 border ${
                  isSelected
                    ? 'bg-purple-950/60 border-purple-400/80 shadow-[0_0_20px_rgba(168,85,247,0.35)] scale-105'
                    : 'bg-cosmic-950/40 border-slate-800/80 hover:border-slate-600 hover:bg-cosmic-850/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Energy Sphere Vortex */}
                  <div
                    className="relative w-8 h-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 shadow-md"
                    style={{
                      backgroundColor: chakra.color,
                      boxShadow: isSelected ? `0 0 16px ${chakra.color}` : 'none'
                    }}
                  >
                    <span className="text-[10px] font-black text-slate-950 tracking-tighter">
                      {idx + 1}
                    </span>
                    {isSelected && (
                      <span className="absolute inset-0 rounded-full animate-ping opacity-30" style={{ backgroundColor: chakra.color }} />
                    )}
                  </div>

                  <div className="text-left">
                    <p className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                      {chakra.name}
                    </p>
                    <p className="text-[10px] text-slate-400 italic font-serif">
                      {chakra.sanskrit} • {chakra.element}
                    </p>
                  </div>
                </div>

                {/* Score Pill / Frequency */}
                <div className="flex items-center gap-2">
                  {score !== undefined ? (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-medium ${
                        score >= 7
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/50'
                          : score >= 4
                          ? 'bg-amber-950/80 text-amber-300 border border-amber-800/50'
                          : 'bg-red-950/80 text-red-300 border border-red-800/50'
                      }`}
                    >
                      {score}/10
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-mono">
                      {chakra.frequency}Hz
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Chakra Deep-Dive Showcase with Sacred Geometry Mandala */}
      <div className="flex-1 w-full bg-cosmic-950/70 border border-purple-900/20 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
        <div>
          {/* Header & Interactive Mandala */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div>
              <span
                className="inline-block px-3 py-1 rounded-full text-xs font-medium tracking-wide border mb-2"
                style={{
                  borderColor: `${selectedChakra.color}60`,
                  color: selectedChakra.color,
                  backgroundColor: `${selectedChakra.color}15`
                }}
              >
                {selectedChakra.sanskrit.toUpperCase()} • {selectedChakra.element.toUpperCase()}
              </span>
              <h3 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                {selectedChakra.name}
                <Sparkles className="w-5 h-5 text-amber-300 opacity-80" />
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                <span className="font-semibold text-slate-300">Seat:</span> {selectedChakra.location}
              </p>
            </div>

            {/* Sacred Geometry Canvas Rendering */}
            <SacredGeometryCanvas chakra={selectedChakra} isSoundActive={true} />
          </div>

          {/* Core Theme */}
          <div className="p-3.5 bg-purple-950/20 rounded-xl border border-purple-900/30 mb-4">
            <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider mb-1">
              Core Energy Axis
            </p>
            <p className="text-sm text-slate-200 leading-relaxed font-light">
              {selectedChakra.coreTheme}
            </p>
          </div>

          {/* Balanced vs Imbalanced */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-900/30">
              <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Balanced State
              </p>
              <ul className="text-xs text-slate-300 space-y-1">
                {selectedChakra.balancedQualities.slice(0, 3).map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-400">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-red-950/20 border border-red-900/30">
              <p className="text-[11px] font-semibold text-red-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                Blockage Signals
              </p>
              <ul className="text-xs text-slate-300 space-y-1">
                {selectedChakra.imbalanceSymptoms.slice(0, 3).map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-red-400">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Seed Mantra & Affirmation */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/30 via-slate-900/40 to-purple-950/30 border border-purple-800/30">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-widest">
                Affirmation & Bija Mantra
              </span>
              <span className="text-xs font-mono font-bold text-slate-300 px-2 py-0.5 rounded bg-black/40 border border-slate-700">
                Mantra: {selectedChakra.mantra}
              </span>
            </div>
            <p className="text-sm italic text-purple-200 font-serif">
              "{selectedChakra.affirmation}"
            </p>
          </div>
        </div>

        {/* Quick Footer Badges */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div>
            <span className="text-slate-300 font-medium">Yoga Asana:</span> {selectedChakra.yogaPose}
          </div>
          <div>
            <span className="text-slate-300 font-medium">Crystals:</span> {selectedChakra.gemstones.slice(0, 2).join(', ')}
          </div>
        </div>
      </div>
    </div>
  );
};
