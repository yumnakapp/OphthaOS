import React, { useRef, useState } from 'react';
import { DatabaseBackup, ChevronLeft, Download, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { downloadDatabaseBackup, importDatabaseFromFile } from './Core_Database';

export default function BackupSettings({ onBack }) {
  const fileInputRef = useRef(null);
  const [exportState, setExportState] = useState('idle'); // idle | working | done | error
  const [importState, setImportState] = useState('idle');
  const [importSummary, setImportSummary] = useState(null);
  const [wipeFirst, setWipeFirst] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleExport = async () => {
    setExportState('working');
    try {
      await downloadDatabaseBackup();
      setExportState('done');
    } catch {
      setExportState('error');
    }
  };

  const handleFileChosen = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (wipeFirst && !confirmWipe) {
      e.target.value = '';
      return; // guarded below by the explicit confirm checkbox
    }

    setImportState('working');
    setImportSummary(null);
    try {
      const result = await importDatabaseFromFile(file, { wipeFirst });
      setImportSummary(result);
      setImportState('done');
    } catch (err) {
      setImportSummary({ error: err.message });
      setImportState('error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-slate-500/10 rounded-lg">
          <DatabaseBackup className="w-5 h-5 text-slate-300" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">النسخ الاحتياطي</h1>
          <p className="text-[11px] text-slate-500">Backup & Restore</p>
        </div>
      </header>

      <main className="p-4 pb-10 max-w-2xl mx-auto space-y-4">
        <p className="text-xs text-amber-300/90 bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl leading-relaxed">
          ⚠️ الجهاز يجب ألا يكون النسخة الوحيدة من بياناتك. صدّر نسخة احتياطية بانتظام — خاصة بعد إضافة ملاحظات
          سريرية أو وصفات مفضّلة.
        </p>

        {/* EXPORT */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Download className="w-4 h-4 text-cyan-400" /> تصدير نسخة احتياطية
          </h2>
          <p className="text-xs text-slate-500">
            يحفظ اللقاءات، ملاحظاتك الشخصية، المفضلة، والسجلات المحفوظة كملف JSON على جهازك.
          </p>
          <button
            onClick={handleExport}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium py-3 rounded-xl transition flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> تنزيل النسخة الاحتياطية
          </button>
          {exportState === 'done' && (
            <p className="text-xs text-emerald-400 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> تم التنزيل بنجاح</p>
          )}
          {exportState === 'error' && (
            <p className="text-xs text-rose-400">تعذّر التصدير — حاول مجدداً</p>
          )}
        </div>

        {/* IMPORT */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Upload className="w-4 h-4 text-emerald-400" /> استعادة من نسخة احتياطية
          </h2>

          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={wipeFirst}
              onChange={(e) => { setWipeFirst(e.target.checked); setConfirmWipe(false); }}
              className="accent-rose-500"
            />
            امسح البيانات الحالية قبل الاستعادة (استبدال كامل بدلاً من الدمج)
          </label>

          {wipeFirst && (
            <label className="flex items-start gap-2 text-xs text-rose-300 bg-rose-500/5 border border-rose-500/20 p-2.5 rounded-lg">
              <input
                type="checkbox"
                checked={confirmWipe}
                onChange={(e) => setConfirmWipe(e.target.checked)}
                className="mt-0.5 accent-rose-500"
              />
              <span>أفهم أن هذا سيحذف جميع بياناتك الحالية بشكل نهائي قبل الاستعادة.</span>
            </label>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={wipeFirst && !confirmWipe}
            className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-sm font-medium py-3 rounded-xl transition flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" /> اختر ملف النسخة الاحتياطية (.json)
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileChosen} className="hidden" />

          {importState === 'working' && <p className="text-xs text-slate-400">جارٍ الاستعادة...</p>}
          {importState === 'done' && importSummary && (
            <div className="text-xs text-emerald-400 space-y-1">
              <p className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> تمت الاستعادة بنجاح</p>
              <ul className="text-slate-500 pr-4 list-disc">
                {Object.entries(importSummary.restored ?? {}).map(([store, count]) => (
                  <li key={store}>{store}: {count} سجل</li>
                ))}
              </ul>
            </div>
          )}
          {importState === 'error' && (
            <p className="text-xs text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {importSummary?.error ?? 'فشلت الاستعادة'}
            </p>
          )}
        </div>

        <p className="text-[10px] text-slate-600 leading-relaxed px-1">
          النسخة الاحتياطية تشمل فقط بياناتك الشخصية (الملاحظات، المفضلة، السجلات المحفوظة) — لا تشمل محتوى الأدوية
          والوصفات المرجعي الذي يأتي مثبتاً مع التطبيق نفسه.
        </p>
      </main>
    </div>
  );
}
