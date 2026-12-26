import React, { useState, useEffect } from 'react';
import { ChakraData } from '../types';
import { chakraSynth } from '../services/audioService';
import { Play, Square, Wind, Sparkles } from 'lucide-react';

interface BreathworkGuideProps {
  chakra: ChakraData;
}

type BreathPattern = 'box' | 'relax' | 'vitality';

export const BreathworkGuide: React.FC<BreathworkGuideProps> = ({ chakra }) => {
  const [isActive, setIsActive] = useState(false);
  const [pattern, setPattern] = useState<BreathPattern>('box');
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Pause'>('Inhale');
  const [countdown, setCountdown] = useState(4);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  // Patterns defined in seconds: [inhale, hold, exhale, pause]
  const patternDurations: Record<BreathPattern, { times: [number, number, number, number]; label: string; desc: string }> = {
    box: { times: [4, 4, 4, 4], label: 'Box Breathing (Samavritti)', desc: 'Equanimity, stress eradication, and laser focus' },
    relax: { times: [4, 7, 8, 0], label: '4-7-8 Soothing Breath', desc: 'Vagus nerve reset, deep surrender, and peace' },
    vitality: { times: [4, 2, 4, 1], label: 'Prana Surge Breath', desc: 'Awakening vitality, clearing sluggish energy' }
  };

  useEffect(() => {
    let interval: any = null;

    if (isActive) {
      const currentConfig = patternDurations[pattern].times;
      interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            // Transition to next phase
            if (phase === 'Inhale') {
              if (currentConfig[1] > 0) {
                setPhase('Hold');
                return currentConfig[1];
              } else {
                setPhase('Exhale');
                return currentConfig[2];
              }
            } else if (phase === 'Hold') {
              setPhase('Exhale');
              return currentConfig[2];
            } else if (phase === 'Exhale') {
              if (currentConfig[3] > 0) {
                setPhase('Pause');
                return currentConfig[3];
              } else {
                setCyclesCompleted((c) => c + 1);
                chakraSynth.playBellChime();
                setPhase('Inhale');
                return currentConfig[0];
              }
            } else {
              // from Pause to Inhale
              setCyclesCompleted((c) => c + 1);
              chakraSynth.playBellChime();
              setPhase('Inhale');
              return currentConfig[0];
            }
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, phase, pattern]);

  const toggleBreath = () => {
    if (isActive) {
      setIsActive(false);
      setPhase('Inhale');
      setCountdown(patternDurations[pattern].times[0]);
    } else {
      setIsActive(true);
      setPhase('Inhale');
      setCountdown(patternDurations[pattern].times[0]);
      chakraSynth.playBellChime();
    }
  };

  const currentPatternInfo = patternDurations[pattern];

  return (
    <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
      {/* Left side: Pattern selection & description */}
      <div className="flex-1 w-full space-y-4">
        <div className="flex items-center gap-2">
          <Wind className="w-5 h-5 text-cyan-400" />
          <h3 className="text-xl font-bold text-white tracking-tight">Pranayama Energy Guide</h3>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Channel prana (vital life-force) through your energetic meridian. Synced with the frequency of <span className="font-semibold text-slate-200">{chakra.name}</span>.
        </p>

        {/* Technique Picker */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(patternDurations) as BreathPattern[]).map((key) => {
            const item = patternDurations[key];
            const isSelected = pattern === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setPattern(key);
                  if (isActive) {
                    setIsActive(false);
                  }
                  setPhase('Inhale');
                  setCountdown(patternDurations[key].times[0]);
                }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-purple-950/70 border-purple-500/80 text-white shadow-md'
                    : 'bg-black/30 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <p className="text-xs font-semibold">{item.label}</p>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{item.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Stats and button */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-400">
            Cycles Completed: <span className="font-mono font-bold text-purple-300">{cyclesCompleted}</span>
          </div>

          <button
            onClick={toggleBreath}
            className={`px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all shadow-lg ${
              isActive
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-900/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
            }`}
          >
            {isActive ? (
              <>
                <Square className="w-4 h-4 fill-white" />
                <span>Pause Breath</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Begin Pranayama</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right side: Hypnotic breathing wheel orb */}
      <div className="flex flex-col items-center justify-center relative w-64 h-64">
        {/* Outer glowing pulsing halo */}
        <div
          className={`absolute rounded-full transition-all duration-1000 ${
            isActive && phase === 'Inhale'
              ? 'scale-125 opacity-40'
              : isActive && phase === 'Exhale'
              ? 'scale-75 opacity-20'
              : 'scale-100 opacity-25'
          }`}
          style={{
            width: '180px',
            height: '180px',
            backgroundColor: chakra.color,
            filter: 'blur(30px)'
          }}
        />

        {/* Animated Circle Target */}
        <div
          className={`relative rounded-full border-2 flex flex-col items-center justify-center transition-all duration-1000 backdrop-blur-md ${
            isActive && phase === 'Inhale'
              ? 'w-48 h-48 bg-purple-950/80 border-cyan-400 shadow-[0_0_35px_rgba(6,182,212,0.4)]'
              : isActive && phase === 'Hold'
              ? 'w-48 h-48 bg-purple-950/90 border-amber-400 shadow-[0_0_35px_rgba(234,179,8,0.4)]'
              : isActive && phase === 'Exhale'
              ? 'w-36 h-36 bg-purple-950/50 border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.3)]'
              : 'w-44 h-44 bg-cosmic-950/80 border-slate-700'
          }`}
        >
          <span className="text-xs uppercase tracking-widest font-bold text-slate-300 mb-1">
            {isActive ? phase : 'Ready'}
          </span>
          <span className="text-4xl font-mono font-black text-white">
            {isActive ? countdown : '4'}
          </span>
          <span className="text-[10px] text-slate-400 mt-1 italic">
            {isActive ? `${chakra.mantra} Vibration` : 'Click to start'}
          </span>
        </div>
      </div>
    </div>
  );
};
