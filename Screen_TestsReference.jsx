import React, { useMemo, useState } from 'react';
import { ClipboardList, ChevronLeft, ChevronDown, Search, Grid3x3 } from 'lucide-react';
import { CLINICAL_TESTS, TEST_CATEGORIES } from './Data_ClinicalTests';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

export default function ClinicalTestsReference({ onBack, onOpenAmslerGrid }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [openKey, setOpenKey] = useState(null);

  const filtered = useMemo(() => {
    return CLINICAL_TESTS.filter(test => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || test.title.toLowerCase().includes(q) || test.whatFor.toLowerCase().includes(q);
      const matchesCategory = !category || test.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [query, category]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-cyan-500/10 rounded-lg">
          <ClipboardList className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">دليل الفحوصات السريرية</h1>
          <p className="text-[11px] text-slate-500">مرجع سريع: كل فحص وطريقة أدائه</p>
        </div>
      </header>

      <div className="p-4 bg-slate-900/40 border-b border-slate-800/60 space-y-3">
        <div className="relative">
          <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="بحث عن فحص..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${!category ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
          >
            الكل
          </button>
          {TEST_CATEGORIES.map(cat => (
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

      <main className="p-4 pb-10 max-w-2xl mx-auto space-y-3">
        {filtered.map(test => {
          const isOpen = openKey === test.key;
          return (
            <div key={test.key} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenKey(isOpen ? null : test.key)}
                className="w-full flex items-center gap-3 p-4 text-right active:bg-slate-800/60 transition"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-100">{test.title}</h3>
                  <p className="text-[10.5px] text-slate-500">{test.category}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-800 pt-4">
                  <p className="text-xs text-slate-300 bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
                    <strong className="text-cyan-400">لماذا: </strong>{test.whatFor}
                  </p>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">كيف تُجرى</p>
                    <ol className="space-y-1.5">
                      {test.howTo.map((step, i) => (
                        <li key={i} className="text-xs text-slate-300 leading-relaxed flex gap-2">
                          <span className="text-slate-600 shrink-0">{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {test.interactive === 'amsler' && (
                    <button
                      onClick={onOpenAmslerGrid}
                      className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold py-3 rounded-xl transition"
                    >
                      <Grid3x3 className="w-4 h-4" />
                      افتح الشبكة الحية لعرضها على المريض
                    </button>
                  )}

                  <ClinicalStatusBadge itemId={`test_${test.key}`} source={test.evidenceSource} />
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
