import React, { useMemo, useState } from 'react';
import { BookMarked, ChevronLeft, ChevronDown, Search } from 'lucide-react';
import { SYMPTOMS_SIGNS, SS_CATEGORIES, SS_TYPES } from './Data_SymptomsAndSigns';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

const TYPE_LABELS = { Symptom: 'عرض (Symptom)', Sign: 'علامة (Sign)' };
const TYPE_COLOR = { Symptom: 'text-amber-400 bg-amber-500/10 border-amber-500/30', Sign: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' };

export default function SymptomsSignsReference({ onBack }) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState(null);
  const [category, setCategory] = useState(null);
  const [openKey, setOpenKey] = useState(null);

  const filtered = useMemo(() => {
    return SYMPTOMS_SIGNS
      .filter(item => {
        const q = query.trim().toLowerCase();
        const matchesQuery = !q || item.term.toLowerCase().includes(q) || item.definition.toLowerCase().includes(q);
        const matchesType = !typeFilter || item.type === typeFilter;
        const matchesCategory = !category || item.category === category;
        return matchesQuery && matchesType && matchesCategory;
      })
      .sort((a, b) => a.term.localeCompare(b.term, 'ar'));
  }, [query, typeFilter, category]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-amber-500/10 rounded-lg">
          <BookMarked className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">الأعراض والعلامات</h1>
          <p className="text-[11px] text-slate-500">{filtered.length} من {SYMPTOMS_SIGNS.length} — مفرزة أبجدياً</p>
        </div>
      </header>

      <div className="p-4 bg-slate-900/40 border-b border-slate-800/60 space-y-3">
        <div className="relative">
          <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث عن عرض أو علامة..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-amber-500 transition"
          />
        </div>

        <div className="flex gap-2">
          {SS_TYPES.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(typeFilter === t ? null : t)}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition
                ${typeFilter === t ? TYPE_COLOR[t] : 'bg-slate-900 border-slate-800 text-slate-500'}`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${!category ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
          >
            كل الفئات
          </button>
          {SS_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${category === cat ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="p-4 pb-10 max-w-2xl mx-auto space-y-2.5">
        {filtered.map(item => {
          const isOpen = openKey === item.key;
          return (
            <div key={item.key} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenKey(isOpen ? null : item.key)}
                className="w-full flex items-center gap-3 p-4 text-right active:bg-slate-800/60 transition"
              >
                <span className={`shrink-0 text-[9.5px] font-bold px-2 py-1 rounded-md border ${TYPE_COLOR[item.type]}`}>
                  {item.type === 'Symptom' ? 'عرض' : 'علامة'}
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-100">{item.term}</h3>
                  <p className="text-[10.5px] text-slate-500">{item.category}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-800 pt-4">
                  <p className="text-xs text-slate-300 leading-relaxed">{item.definition}</p>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">التشخيصات المحتملة الرئيسية</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.keyDifferentials.map((d, i) => (
                        <span key={i} className="text-[11px] bg-slate-950/60 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-full">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ClinicalStatusBadge itemId={`ss_${item.key}`} source={item.evidenceSource} />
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
