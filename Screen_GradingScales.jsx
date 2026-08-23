import React, { useMemo, useState } from 'react';
import { Layers, ChevronLeft, ChevronDown, Search } from 'lucide-react';
import { GRADING_SCALES, GRADING_CATEGORIES } from './Data_GradingScales';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

export default function GradingScales({ onBack }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [openKey, setOpenKey] = useState(null);

  const filtered = useMemo(() => {
    return GRADING_SCALES.filter(scale => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || scale.title.toLowerCase().includes(q) || scale.description.toLowerCase().includes(q);
      const matchesCategory = !category || scale.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [query, category]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-violet-500/10 rounded-lg">
          <Layers className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">معايير التصنيف والدرجات</h1>
          <p className="text-[11px] text-slate-500">مرجع سريع لتقييم الشدة أثناء الفحص</p>
        </div>
      </header>

      <div className="p-4 bg-slate-900/40 border-b border-slate-800/60 space-y-3">
        <div className="relative">
          <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث عن مقياس تصنيف..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 transition"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${!category ? 'bg-violet-600/20 border-violet-500 text-violet-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
          >
            الكل
          </button>
          {GRADING_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${category === cat ? 'bg-violet-600/20 border-violet-500 text-violet-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="p-4 pb-10 max-w-2xl mx-auto space-y-3">
        {filtered.map(scale => {
          const isOpen = openKey === scale.key;
          return (
            <div key={scale.key} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenKey(isOpen ? null : scale.key)}
                className="w-full flex items-center gap-3 p-4 text-right active:bg-slate-800/60 transition"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-100">{scale.title}</h3>
                  <p className="text-[10.5px] text-slate-500">{scale.category}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-800 pt-4">
                  <p className="text-xs text-slate-400 leading-relaxed">{scale.description}</p>
                  <div className="bg-slate-950/50 border border-slate-800/60 rounded-xl overflow-hidden">
                    {scale.grades.map((g, i) => (
                      <div key={i} className="flex gap-3 p-3 border-b border-slate-800/50 last:border-b-0">
                        <span className="shrink-0 font-mono text-xs font-bold text-violet-400 w-16">{g.grade}</span>
                        <span className="text-xs text-slate-300 leading-relaxed">{g.criteria}</span>
                      </div>
                    ))}
                  </div>
                  <ClinicalStatusBadge itemId={`grade_${scale.key}`} source={scale.source} />
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <p className="text-center text-sm text-slate-500 py-12">لا توجد نتائج مطابقة</p>}
      </main>
    </div>
  );
}
