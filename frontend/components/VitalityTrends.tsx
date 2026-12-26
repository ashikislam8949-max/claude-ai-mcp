import React from 'react';
import { DailyLog } from '../types';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import { CHAKRAS } from '../constants';
import { Activity, BarChart2, Calendar } from 'lucide-react';

interface VitalityTrendsProps {
  logs: DailyLog[];
  currentScores: Record<string, number>;
}

export const VitalityTrends: React.FC<VitalityTrendsProps> = ({ logs, currentScores }) => {
  // Radar data format for current chakras balance
  const radarData = CHAKRAS.map((chakra) => ({
    chakra: chakra.name.replace(' Chakra', ''),
    score: currentScores[chakra.id] ?? 7,
    fullMark: 10
  }));

  // Historical trend data (last 7 logs formatted)
  const historyData = [...logs]
    .reverse()
    .slice(-7)
    .map((log) => ({
      date: log.date.slice(5), // mm-dd
      vitality: log.overallVitality,
      mindfulness: log.mindfulnessMinutes
    }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Radar Chart: Current Energy Polygon */}
      <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-400" />
              Chakra Harmonic Polygon
            </h4>
            <p className="text-xs text-slate-400">Current balance across all 7 vital centers</p>
          </div>
          <span className="text-xs text-purple-300 font-mono bg-purple-950/60 px-2.5 py-1 rounded-full border border-purple-800/40">
            Realtime Synthesis
          </span>
        </div>

        <div className="w-full h-64 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="75%">
              <PolarGrid stroke="#2e265c" strokeOpacity={0.6} />
              <PolarAngleAxis dataKey="chakra" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
              <PolarRadiusAxis angle={30} domain={[0, 10]} stroke="#64748b" tick={false} />
              <Radar
                name="Energy"
                dataKey="score"
                stroke="#a855f7"
                fill="#a855f7"
                fillOpacity={0.4}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Area Chart: Daily Vitality & Mindfulness Trend */}
      <div className="bg-cosmic-900/80 border border-purple-900/30 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-emerald-400" />
              7-Day Vitality & Mindfulness
            </h4>
            <p className="text-xs text-slate-400">Progression of overall energy and meditation practice</p>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Vitality (1-10)
            </span>
          </div>
        </div>

        <div className="w-full h-64">
          {historyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData}>
                <defs>
                  <linearGradient id="vitalityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 10]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e0c1c',
                    borderColor: '#2e265c',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="vitality"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#vitalityGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <Calendar className="w-8 h-8 mb-2 opacity-40 text-purple-400" />
              <p className="text-xs">No historical logs yet. Save your first daily check-in below to start graphing!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
