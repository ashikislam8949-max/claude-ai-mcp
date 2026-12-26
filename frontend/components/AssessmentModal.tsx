import React, { useState } from 'react';
import { ASSESSMENT_QUESTIONS, CHAKRAS } from '../constants';
import { ChakraId } from '../types';
import { Sparkles, CheckCircle2, X } from 'lucide-react';

interface AssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (scores: Record<ChakraId, number>) => void;
}

export const AssessmentModal: React.FC<AssessmentModalProps> = ({
  isOpen,
  onClose,
  onComplete
}) => {
  if (!isOpen) return null;

  const [answers, setAnswers] = useState<Record<number, number>>({
    1: 7,
    2: 7,
    3: 7,
    4: 7,
    5: 7,
    6: 7,
    7: 7
  });

  const handleScoreChange = (questionId: number, value: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleFinish = () => {
    const scores: Record<ChakraId, number> = {
      root: answers[1] || 5,
      sacral: answers[2] || 5,
      solar: answers[3] || 5,
      heart: answers[4] || 5,
      throat: answers[5] || 5,
      thirdeye: answers[6] || 5,
      crown: answers[7] || 5
    };

    onComplete(scores);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-cosmic-900 border border-purple-800/40 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-purple-900/30 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              Chakra Energy Assessment
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Rate how strongly you resonate with each statement from 1 (severely blocked) to 10 (fully open).
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Questions list */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {ASSESSMENT_QUESTIONS.map((q) => {
            const chakra = CHAKRAS.find((c) => c.id === q.chakra);
            const currentVal = answers[q.id] || 5;

            return (
              <div
                key={q.id}
                className="p-4 rounded-2xl bg-cosmic-950/60 border border-slate-800/80 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
                    style={{
                      color: chakra?.color,
                      borderColor: `${chakra?.color}50`,
                      backgroundColor: `${chakra?.color}15`
                    }}
                  >
                    {chakra?.name} ({chakra?.sanskrit})
                  </span>
                  <span className="text-sm font-mono font-bold text-purple-300">
                    {currentVal}/10
                  </span>
                </div>

                <p className="text-sm text-slate-200">{q.question}</p>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest">Depleted</span>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={currentVal}
                    onChange={(e) => handleScoreChange(q.id, parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest">Harmonious</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="p-6 border-t border-purple-900/30 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleFinish}
            className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-purple-900/50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Calculate Energy Alignment</span>
          </button>
        </div>
      </div>
    </div>
  );
};
