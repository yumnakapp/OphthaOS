import React, { useEffect, useState } from 'react';
import { ClipboardCheck, ChevronLeft, Play, Square, Check, X, RotateCcw } from 'lucide-react';
import { TEST_SCENARIOS, TEST_STATUS } from './Data_TestScenarios';

function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function ScenarioCard({ scenario, state, onStart, onStop, onSetStatus, onReset }) {
  const isRunning = state.startedAt && !state.stoppedAt;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [isRunning]);

  const elapsed = state.startedAt
    ? (state.stoppedAt ?? now) - state.startedAt
    : 0;

  const withinTarget = state.stoppedAt && elapsed <= 5 * 60 * 1000;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-100">{scenario.title}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{scenario.goal}</p>
        </div>
        {state.status !== TEST_STATUS.PENDING && (
          <span className={`shrink-0 p-1.5 rounded-full ${state.status === TEST_STATUS.PASS ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
            {state.status === TEST_STATUS.PASS ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
          </span>
        )}
      </div>

      <ol className="space-y-1.5 pr-1">
        {scenario.steps.map((step, i) => (
          <li key={i} className="text-xs text-slate-400 flex gap-2">
            <span className="text-slate-600 shrink-0">{i + 1}.</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
        <div className="flex items-center gap-2">
          {!state.startedAt && (
            <button onClick={onStart} className="flex items-center gap-1.5 text-xs bg-cyan-600/20 border border-cyan-600/40 text-cyan-300 px-3 py-2 rounded-lg">
              <Play className="w-3.5 h-3.5" /> ابدأ
            </button>
          )}
          {isRunning && (
            <button onClick={onStop} className="flex items-center gap-1.5 text-xs bg-rose-600/20 border border-rose-600/40 text-rose-300 px-3 py-2 rounded-lg">
              <Square className="w-3.5 h-3.5" /> أوقف
            </button>
          )}
          {state.startedAt && (
            <span className={`text-xs font-mono tabular-nums ${withinTarget ? 'text-emerald-400' : state.stoppedAt ? 'text-rose-400' : 'text-slate-400'}`}>
              {formatElapsed(elapsed)}
            </span>
          )}
        </div>

        {state.stoppedAt && (
          <div className="flex items-center gap-1.5">
            <button onClick={() => onSetStatus(TEST_STATUS.PASS)} className={`p-1.5 rounded-lg ${state.status === TEST_STATUS.PASS ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-500 hover:text-emerald-400'}`}>
              <Check className="w-4 h-4" />
            </button>
            <button onClick={() => onSetStatus(TEST_STATUS.FAIL)} className={`p-1.5 rounded-lg ${state.status === TEST_STATUS.FAIL ? 'bg-rose-500/20 text-rose-400' : 'text-slate-500 hover:text-rose-400'}`}>
              <X className="w-4 h-4" />
            </button>
            <button onClick={onReset} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ClinicalTestingMode({ onBack }) {
  const [states, setStates] = useState(() =>
    Object.fromEntries(TEST_SCENARIOS.map(s => [s.id, { startedAt: null, stoppedAt: null, status: TEST_STATUS.PENDING }]))
  );

  const update = (id, patch) => setStates(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const passCount = Object.values(states).filter(s => s.status === TEST_STATUS.PASS).length;
  const failCount = Object.values(states).filter(s => s.status === TEST_STATUS.FAIL).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-violet-500/10 rounded-lg">
          <ClipboardCheck className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">وضع الاختبار السريري</h1>
          <p className="text-[11px] text-slate-500">
            ناجح: {passCount} — راسب: {failCount} — متبقي: {TEST_SCENARIOS.length - passCount - failCount}
          </p>
        </div>
      </header>

      <main className="p-4 pb-10 max-w-2xl mx-auto space-y-3">
        <p className="text-[11px] text-slate-500 px-1 leading-relaxed">
          الهدف: كل سيناريو يجب أن يكتمل خلال أقل من 5 دقائق (مدة اللقاء العيادي المعتاد). هذا الوضع لا يُخزَّن — أداة فحص ذاتي فقط.
        </p>
        {TEST_SCENARIOS.map(scenario => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            state={states[scenario.id]}
            onStart={() => update(scenario.id, { startedAt: Date.now(), stoppedAt: null, status: TEST_STATUS.PENDING })}
            onStop={() => update(scenario.id, { stoppedAt: Date.now() })}
            onSetStatus={(status) => update(scenario.id, { status })}
            onReset={() => update(scenario.id, { startedAt: null, stoppedAt: null, status: TEST_STATUS.PENDING })}
          />
        ))}
      </main>
    </div>
  );
}
