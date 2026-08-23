import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pill, FileText, AlertTriangle, Calculator, ClipboardList, Layers, BookMarked, HelpCircle } from 'lucide-react';
import { getAllContentStatuses } from './Core_Database';
import { getAllContentItemsWithMeta } from './Core_ContentRegistry';

const STATUS_META = {
  draft: { label: 'Draft', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  reviewed: { label: 'Reviewed', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  verified: { label: 'Verified', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
};

const TYPE_META = {
  medication: { label: 'الأدوية', icon: Pill },
  prescription: { label: 'الوصفات', icon: FileText },
  emergency: { label: 'الطوارئ', icon: AlertTriangle },
  calculator: { label: 'الحاسبات', icon: Calculator },
  test: { label: 'الفحوصات السريرية', icon: ClipboardList },
  grading: { label: 'معايير التصنيف', icon: Layers },
  symptomSign: { label: 'الأعراض والعلامات', icon: BookMarked },
  complaint: { label: 'مكتبة الشكاوى', icon: HelpCircle },
};

export default function ContentReviewScreen({ onBack, onNavigateToItem, initialStatusFilter = 'draft' }) {
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [statusMap, setStatusMap] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const map = await getAllContentStatuses();
      if (!cancelled) { setStatusMap(map); setLoaded(true); }
    })();
    return () => { cancelled = true; };
  }, []);

  const allItems = useMemo(() => getAllContentItemsWithMeta(), []);

  const filtered = useMemo(() => {
    return allItems.filter(item => (statusMap[item.id] ?? 'draft') === statusFilter);
  }, [allItems, statusMap, statusFilter]);

  const grouped = useMemo(() => {
    const byType = {};
    for (const item of filtered) {
      byType[item.type] = byType[item.type] || [];
      byType[item.type].push(item);
    }
    return Object.entries(byType);
  }, [filtered]);

  const meta = STATUS_META[statusFilter];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-sm font-semibold">مراجعة المحتوى</h1>
          <p className="text-[11px] text-slate-500">{loaded ? `${filtered.length} عنصر` : 'جارٍ التحميل...'}</p>
        </div>
      </header>

      <div className="p-4 flex gap-2 border-b border-slate-800/60">
        {Object.entries(STATUS_META).map(([key, m]) => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition
              ${statusFilter === key ? `${m.bg} ${m.border} ${m.color}` : 'bg-slate-900 border-slate-800 text-slate-500'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <main className="p-4 max-w-2xl mx-auto space-y-5">
        {!loaded && <p className="text-center text-sm text-slate-500 py-12">جارٍ التحميل...</p>}

        {loaded && filtered.length === 0 && (
          <p className="text-center text-sm text-slate-500 py-12">
            لا توجد عناصر بحالة <span className={meta.color}>{meta.label}</span> حالياً
          </p>
        )}

        {grouped.map(([type, items]) => {
          const t = TYPE_META[type];
          const Icon = t.icon;
          return (
            <div key={type}>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2 px-1 flex items-center gap-1.5">
                <Icon className="w-3.5 h-3.5" /> {t.label} ({items.length})
              </p>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800/60">
                {items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => onNavigateToItem(item.navigate)}
                    className="w-full flex items-center justify-between gap-2 p-3.5 text-right hover:bg-slate-800/40 transition"
                  >
                    <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                    <span className="flex-1 text-sm text-slate-200 truncate">{item.title}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
