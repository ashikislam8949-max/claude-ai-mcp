import React, { useState, useEffect } from 'react';
import { ChakraData } from '../types';
import { chakraSynth } from '../services/audioService';
import {
  Play,
  Square,
  Volume2,
  VolumeX,
  Volume1,
  Waves,
  Clock,
  Sparkles,
  Radio
} from 'lucide-react';

interface SolfeggioPlayerProps {
  chakra: ChakraData;
  onNextChakra?: () => void;
}

export const SolfeggioPlayer: React.FC<SolfeggioPlayerProps> = ({ chakra, onNextChakra }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [binauralBeat, setBinauralBeat] = useState(4); // 4Hz = Theta, 8Hz = Alpha
  const [volume, setVolume] = useState(0.5);
  const [droneEnabled, setDroneEnabled] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    // When active chakra changes, refresh frequencies if currently playing
    if (isPlaying) {
      chakraSynth.playSolfeggio(chakra.frequency, binauralBeat, droneEnabled);
    }
  }, [chakra.id, chakra.frequency]);

  // Session timer countdown effect
  useEffect(() => {
    let interval: any = null;
    if (isPlaying && remainingSeconds !== null && remainingSeconds > 0) {
      interval = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev !== null && prev <= 1) {
            setIsPlaying(false);
            setTimerMinutes(null);
            return null;
          }
          return prev !== null ? prev - 1 : null;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isPlaying, remainingSeconds]);

  const toggleSound = () => {
    if (isPlaying) {
      chakraSynth.stop();
      setIsPlaying(false);
      setRemainingSeconds(null);
      setTimerMinutes(null);
    } else {
      chakraSynth.playSolfeggio(chakra.frequency, binauralBeat, droneEnabled);
      setIsPlaying(true);
      if (timerMinutes) {
        setRemainingSeconds(timerMinutes * 60);
        chakraSynth.setTimer(timerMinutes, () => {
          setIsPlaying(false);
          setRemainingSeconds(null);
        });
      }
    }
  };

  const handleVolumeChange = (newVal: number) => {
    setVolume(newVal);
    chakraSynth.setVolume(newVal);
  };

  const handleBinauralChange = (hz: number) => {
    setBinauralBeat(hz);
    if (isPlaying) {
      chakraSynth.playSolfeggio(chakra.frequency, hz, droneEnabled);
    }
  };

  const toggleDroneLayer = () => {
    const nextState = !droneEnabled;
    setDroneEnabled(nextState);
    chakraSynth.toggleDrone(nextState);
  };

  const handleSelectTimer = (mins: number) => {
    if (timerMinutes === mins) {
      setTimerMinutes(null);
      setRemainingSeconds(null);
    } else {
      setTimerMinutes(mins);
      if (isPlaying) {
        setRemainingSeconds(mins * 60);
        chakraSynth.setTimer(mins, () => {
          setIsPlaying(false);
          setRemainingSeconds(null);
        });
      }
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-cosmic-900/90 border border-purple-900/40 rounded-3xl p-5 sm:p-6 backdrop-blur-xl shadow-2xl flex flex-col gap-5 relative overflow-hidden">
      {/* Background soft pulse wave */}
      {isPlaying && (
        <div
          className="absolute inset-0 opacity-10 pointer-events-none animate-pulse-subtle"
          style={{ backgroundColor: chakra.color }}
        />
      )}

      {/* Top row: Frequency display + Status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-slate-950 font-bold shadow-lg transition-transform duration-500"
            style={{
              backgroundColor: chakra.color,
              boxShadow: isPlaying ? `0 0 26px ${chakra.color}` : 'none'
            }}
          >
            {isPlaying ? <Waves className="w-6 h-6 animate-pulse" /> : <Volume2 className="w-6 h-6" />}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-bold text-white tracking-tight">Solfeggio Sound Sanctuary</h4>
              <span
                className="text-[11px] font-mono px-2.5 py-0.5 rounded-full border font-bold"
                style={{
                  color: chakra.color,
                  borderColor: `${chakra.color}60`,
                  backgroundColor: `${chakra.color}15`
                }}
              >
                {chakra.frequency} Hz
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Singing bowl harmonics & brainwave binaural resonator for <strong className="text-slate-200">{chakra.name}</strong>
            </p>
          </div>
        </div>

        {/* Master Play Button + Active Timer Countdown */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {remainingSeconds !== null && (
            <span className="text-xs font-mono font-bold text-amber-300 px-3 py-1 rounded-xl bg-amber-950/40 border border-amber-800/40 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {formatTime(remainingSeconds)}
            </span>
          )}

          <button
            onClick={toggleSound}
            className={`px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg ${
              isPlaying
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/40'
                : 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-900/50'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>End Sound Bath</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Begin Sound Bath</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom controls row: Volume, Binaural Wave, Drone Ambiance, Timer */}
      <div className="pt-3 border-t border-purple-900/20 flex flex-wrap items-center justify-between gap-4">
        {/* Brainwave selection */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400 font-medium">Binaural State:</span>
          <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => handleBinauralChange(4)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                binauralBeat === 4
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Theta wave (Deep restoration, intuition, dream state)"
            >
              Theta (4Hz)
            </button>
            <button
              onClick={() => handleBinauralChange(8)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                binauralBeat === 8
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Alpha wave (Mental calm, anxiety relief, clarity)"
            >
              Alpha (8Hz)
            </button>
          </div>
        </div>

        {/* Cosmic 136.1Hz Om Drone Switch */}
        <button
          onClick={toggleDroneLayer}
          className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
            droneEnabled
              ? 'bg-indigo-950/80 border-indigo-500/80 text-indigo-300'
              : 'bg-black/30 border-slate-800 text-slate-400 hover:text-white'
          }`}
          title="Layer 136.1Hz Cosmic Om Drone for grounded presence"
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Cosmic Om Drone {droneEnabled ? '(On)' : '(Off)'}</span>
        </button>

        {/* Meditation Session Preset Timers */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400 font-medium">Timer:</span>
          {[3, 7, 11, 21].map((mins) => (
            <button
              key={mins}
              onClick={() => handleSelectTimer(mins)}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-medium border transition ${
                timerMinutes === mins
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/60'
                  : 'bg-black/30 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        {/* Volume slider */}
        <div className="flex items-center gap-2">
          {volume === 0 ? (
            <VolumeX className="w-4 h-4 text-slate-500" />
          ) : volume < 0.5 ? (
            <Volume1 className="w-4 h-4 text-slate-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-purple-400" />
          )}
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-20 sm:w-24 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
            title="Master Sound Bath Volume"
          />
        </div>
      </div>
    </div>
  );
};
