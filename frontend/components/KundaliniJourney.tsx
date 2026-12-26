import React, { useState, useEffect } from 'react';
import { CHAKRAS } from '../constants';
import { ChakraData } from '../types';
import { chakraSynth } from '../services/audioService';
import { SacredGeometryCanvas } from './SacredGeometryCanvas';
import { Play, Square, SkipForward, SkipBack, Sparkles, CheckCircle2, Waves, BellRing } from 'lucide-react';

interface KundaliniJourneyProps {
  onSelectChakra: (c: ChakraData) => void;
}

export const KundaliniJourney: React.FC<KundaliniJourneyProps> = ({ onSelectChakra }) => {
  const [isActive, setIsActive] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(60); // 60s per chakra immersion
  const [stepDuration, setStepDuration] = useState(60); // 60s, 90s, or 120s

  const currentChakra = CHAKRAS[currentIndex];

  useEffect(() => {
    let interval: any = null;

    if (isActive) {
      // Play current chakra tone
      chakraSynth.playSolfeggio(currentChakra.frequency, 4, true);

      interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            // Ding bell chime and advance
            chakraSynth.playBellChime();
            if (currentIndex < CHAKRAS.length - 1) {
              const nextIdx = currentIndex + 1;
              setCurrentIndex(nextIdx);
              onSelectChakra(CHAKRAS[nextIdx]);
              return stepDuration;
            } else {
              // Journey finished!
              setIsActive(false);
              chakraSynth.stop();
              return stepDuration;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      chakraSynth.stop();
    }

    return () => {
      clearInterval(interval);
    };
  }, [isActive, currentIndex, stepDuration]);

  const startJourney = () => {
    setIsActive(true);
    setSecondsRemaining(stepDuration);
    chakraSynth.playBellChime();
    onSelectChakra(CHAKRAS[currentIndex]);
  };

  const stopJourney = () => {
    setIsActive(false);
    chakraSynth.stop();
    setSecondsRemaining(stepDuration);
  };

  const nextStep = () => {
    if (currentIndex < CHAKRAS.length - 1) {
      chakraSynth.playBellChime();
      const nIdx = currentIndex + 1;
      setCurrentIndex(nIdx);
      onSelectChakra(CHAKRAS[nIdx]);
      setSecondsRemaining(stepDuration);
    }
  };

  const prevStep = () => {
    if (currentIndex > 0) {
      chakraSynth.playBellChime();
      const pIdx = currentIndex - 1;
      setCurrentIndex(pIdx);
      onSelectChakra(CHAKRAS[pIdx]);
      setSecondsRemaining(stepDuration);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col gap-6 relative overflow-hidden">
      {/* Background glow matching active stage */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none transition-all duration-700 blur-3xl"
        style={{ backgroundColor: currentChakra.color }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-purple-900/30 pb-4 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-widest text-amber-300 uppercase px-2.5 py-0.5 rounded-full bg-amber-950/50 border border-amber-800/40 font-bold">
              Ascending Kundalini Alignment
            </span>
            <span className="text-xs text-slate-400 font-mono">Stage {currentIndex + 1} of 7</span>
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight mt-1">
            7-Stage Full Spectrum Energy Realignment
          </h3>
          <p className="text-xs text-slate-400">
            Automated ascent from Muladhara (Earth grounding) to Sahasrara (Cosmic oneness).
          </p>
        </div>

        {/* Step duration picker */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Pacing:</span>
          {[60, 90, 120].map((dur) => (
            <button
              key={dur}
              onClick={() => {
                setStepDuration(dur);
                if (!isActive) setSecondsRemaining(dur);
              }}
              className={`px-2.5 py-1 rounded-xl text-xs font-mono font-medium border transition ${
                stepDuration === dur
                  ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                  : 'bg-black/40 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {dur}s
            </button>
          ))}
        </div>
      </div>

      {/* 7-Chakra Progress Pipeline */}
      <div className="grid grid-cols-7 gap-2 relative z-10">
        {CHAKRAS.map((c, idx) => {
          const isCurrent = idx === currentIndex;
          const isPassed = idx < currentIndex;

          return (
            <button
              key={c.id}
              onClick={() => {
                setCurrentIndex(idx);
                onSelectChakra(c);
                setSecondsRemaining(stepDuration);
                if (isActive) {
                  chakraSynth.playBellChime();
                }
              }}
              className={`p-2.5 rounded-2xl border text-center transition-all ${
                isCurrent
                  ? 'border-white bg-purple-950/70 shadow-[0_0_15px_rgba(255,255,255,0.25)] scale-105'
                  : isPassed
                  ? 'border-emerald-800/60 bg-emerald-950/20 opacity-90'
                  : 'border-slate-800/80 bg-cosmic-950/40 opacity-50 hover:opacity-80'
              }`}
            >
              <div
                className="w-4 h-4 rounded-full mx-auto mb-1.5 shadow-sm"
                style={{ backgroundColor: c.color }}
              />
              <p className="text-[10px] font-bold text-white truncate">{c.name.replace(' Chakra', '')}</p>
              <p className="text-[9px] font-mono text-slate-400">{c.frequency}Hz</p>
            </button>
          );
        })}
      </div>

      {/* Active Chakra Stage Deep Dive & Mandala */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center p-6 bg-cosmic-950/70 border border-purple-900/20 rounded-2xl relative z-10">
        {/* Sacred geometry live vortex */}
        <div className="flex flex-col items-center justify-center">
          <SacredGeometryCanvas chakra={currentChakra} isSoundActive={isActive} />
          <button
            onClick={() => chakraSynth.strikeSingingBowl(currentChakra.frequency)}
            className="mt-3 px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900 text-purple-200 border border-purple-700/50 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Click to strike Tibetan singing bowl resonance"
          >
            <BellRing className="w-3.5 h-3.5 text-amber-300" />
            <span>Strike Tibetan Singing Bowl</span>
          </button>
        </div>

        {/* Meditation cues */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span
                className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
                style={{
                  color: currentChakra.color,
                  borderColor: `${currentChakra.color}60`,
                  backgroundColor: `${currentChakra.color}15`
                }}
              >
                {currentChakra.sanskrit} • {currentChakra.element}
              </span>
              <span className="text-xl font-mono font-black text-amber-300">
                {formatTime(secondsRemaining)}
              </span>
            </div>
            <h4 className="text-2xl font-bold text-white mt-1">{currentChakra.name}</h4>
            <p className="text-xs text-slate-300 mt-1">{currentChakra.location}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-800/30">
            <p className="text-[10px] font-bold text-purple-300 uppercase tracking-wider mb-1">
              Affirmation Mantra
            </p>
            <p className="text-sm italic text-purple-100 font-serif">
              "{currentChakra.affirmation}"
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-slate-800">
            <span>Bija Mantra: <strong className="text-amber-300 font-mono">{currentChakra.mantra}</strong></span>
            <span>Frequency: <strong className="text-purple-300 font-mono">{currentChakra.frequency} Hz</strong></span>
          </div>

          {/* Player controls */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={prevStep}
              disabled={currentIndex === 0}
              className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 transition"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={isActive ? stopJourney : startJourney}
              className={`flex-1 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition ${
                isActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40'
              }`}
            >
              {isActive ? (
                <>
                  <Square className="w-4 h-4 fill-white" />
                  <span>Pause Ascent</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Begin Kundalini Ascent</span>
                </>
              )}
            </button>

            <button
              onClick={nextStep}
              disabled={currentIndex === CHAKRAS.length - 1}
              className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 transition"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
