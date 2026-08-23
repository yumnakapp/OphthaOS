import React, { useState } from 'react';
import { X, Info, Eye } from 'lucide-react';

const GRID_SIZE = 20; // standard Amsler grid: 20x20 squares (5mm each at 10cm)

export default function AmslerGridTool({ onBack }) {
  const [showInstructions, setShowInstructions] = useState(true);
  const [eye, setEye] = useState('right'); // which eye is being tested, just for the doctor's own tracking

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-50">
      {/* Grid area — fills almost the whole screen, stays square */}
      <div className="flex-1 flex items-center justify-center p-3">
        <div
          className="relative bg-white border-[3px] border-black"
          style={{
            width: 'min(92vw, 85vh)',
            height: 'min(92vw, 85vh)',
            backgroundImage: `
              repeating-linear-gradient(to right, black 0, black 1px, transparent 1px, transparent calc(100% / ${GRID_SIZE})),
              repeating-linear-gradient(to bottom, black 0, black 1px, transparent 1px, transparent calc(100% / ${GRID_SIZE}))
            `,
          }}
        >
          {/* Central fixation dot */}
          <div className="absolute top-1/2 left-1/2 w-3 h-3 -translate-x-1/2 -translate-y-1/2 bg-black rounded-full" />
        </div>
      </div>

      {/* Minimal control bar — doesn't interfere with the test itself */}
      <div className="shrink-0 bg-black/90 backdrop-blur px-4 py-3 flex items-center justify-between gap-3" dir="rtl">
        <button onClick={onBack} className="p-2 text-white/80 hover:text-white">
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 bg-white/10 rounded-full p-1">
          <button
            onClick={() => setEye('right')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${eye === 'right' ? 'bg-white text-black' : 'text-white/70'}`}
          >
            العين اليمنى
          </button>
          <button
            onClick={() => setEye('left')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${eye === 'left' ? 'bg-white text-black' : 'text-white/70'}`}
          >
            العين اليسرى
          </button>
        </div>

        <button onClick={() => setShowInstructions(v => !v)} className="p-2 text-white/80 hover:text-white">
          <Info className="w-5 h-5" />
        </button>
      </div>

      {showInstructions && (
        <div className="absolute inset-x-0 bottom-16 px-4" dir="rtl">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 shadow-2xl text-white space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-400" /> اختبار العين {eye === 'right' ? 'اليمنى' : 'اليسرى'}
            </p>
            <ol className="space-y-1 text-[11px] text-slate-300 leading-relaxed">
              <li>1. غطّي العين الأخرى بدون ضغط عليها</li>
              <li>2. أمسكي الجوال على بعد ~30 سم (طول الذراع تقريباً)، بنظارة القراءة إن كانت تستخدمها</li>
              <li>3. ثبّتي نظرك على النقطة السوداء بالمنتصف طول الوقت</li>
              <li>4. وأنتِ تنظرين للنقطة: هل كل الخطوط تبدو مستقيمة ومتوازية؟ هل فيه أي جزء متموّج، ضبابي، أو مفقود؟</li>
            </ol>
            <button onClick={() => setShowInstructions(false)} className="w-full bg-white/10 text-white text-xs font-medium py-2 rounded-lg mt-1">
              إخفاء التعليمات
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
