import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Pill, ChevronLeft, CheckCircle2, Tag, Layers,
  Star, FileText, Image as ImageIcon, StickyNote, Pencil, X, Camera, Trash2,
} from 'lucide-react';
import { saudiOphthoMeds, MED_TYPES, MED_CLASSES } from './Data_Medications';
import { getPrescriptionsUsingMedication } from './Data_Prescriptions';
import {
  isFavorite, toggleFavorite, getClinicalNote, saveClinicalNote, trackRecentItem,
  saveMediaAsset, getMediaAsset, deleteMediaAsset,
} from './Core_Database';
import { useContentOverride } from './Core_UseContentOverride';
import { useEditMode } from './Core_EditModeContext';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

const availabilityColor = {
  'متوفر بكثرة': 'text-emerald-400',
  'متوفر بمستشفيات القطاع الخاص': 'text-amber-400',
  'شحيح / طلب خاص': 'text-rose-400',
};

/**
 * Downscales an uploaded photo to a max width/height before converting to a
 * data URL, so a 12MP phone photo doesn't bloat IndexedDB. Returns a JPEG
 * data URL at moderate quality — plenty for a "recognize the bottle" photo.
 */
function resizeImageFile(file, maxDimension = 800, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّرت قراءة الصورة'));
    reader.onload = () => {
      img.onerror = () => reject(new Error('تعذّر تحميل الصورة'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function FilterSheet({ mode, options, activeValue, onSelect, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end" dir="rtl">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full bg-slate-900 border-t border-slate-800 rounded-t-3xl p-4 pb-8 max-h-[70vh] overflow-y-auto">
        <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mb-4" />
        <h3 className="text-sm font-semibold text-slate-200 mb-3 px-1">
          {mode === 'type' ? 'الشكل الصيدلاني (Type)' : 'التصنيف الدوائي (Class)'}
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => { onSelect(null); onClose(); }}
            className={`w-full text-right px-3 py-2.5 rounded-xl text-sm ${!activeValue ? 'bg-cyan-600/20 text-cyan-300' : 'text-slate-300'}`}
          >
            الكل
          </button>
          {options.map(opt => (
            <button
              key={opt}
              onClick={() => { onSelect(opt); onClose(); }}
              className={`w-full text-right px-3 py-2.5 rounded-xl text-sm ${activeValue === opt ? 'bg-cyan-600/20 text-cyan-300' : 'text-slate-300'}`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MedListCard({ med, onOpen }) {
  return (
    <button
      onClick={() => onOpen(med)}
      className="w-full text-right bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2.5 hover:border-slate-700 transition"
    >
      <div className="flex justify-between items-start gap-3">
        <div>
          <h3 className="font-bold text-slate-100 text-sm">
            {med.genericName} <span className="text-cyan-400 font-normal text-xs">({med.concentration})</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">{med.brandNames.join('، ')}</p>
        </div>
        {med.saudiPriceSR != null ? (
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] px-2.5 py-1 rounded-full font-medium shrink-0">
            {med.saudiPriceSR} ر.س
          </span>
        ) : (
          <span className="bg-slate-800 text-slate-400 text-[11px] px-2.5 py-1 rounded-full shrink-0">سعر متغير</span>
        )}
      </div>

      <p className="text-xs text-slate-300 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/50 line-clamp-2">
        <strong className="text-cyan-400">الاستطباب: </strong>{med.indication}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px]">
        <span className={`flex items-center gap-1 ${availabilityColor[med.availability]}`}>
          <CheckCircle2 className="w-3.5 h-3.5" /> {med.availability}
        </span>
        <span className="flex items-center gap-1 text-slate-500"><Tag className="w-3 h-3" /> {med.drugClass}</span>
        <span className="flex items-center gap-1 text-slate-500"><Layers className="w-3 h-3" /> {med.type}</span>
      </div>
    </button>
  );
}

function MedEditForm({ med, onSave, onCancel }) {
  const [form, setForm] = useState({
    brandNames: med.brandNames.join('، '),
    concentration: med.concentration,
    indication: med.indication,
    saudiPriceSR: med.saudiPriceSR ?? '',
    alternatives: med.alternatives.join('، '),
    notes: med.notes ?? '',
  });

  const set = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleSave = () => {
    onSave({
      brandNames: form.brandNames.split('،').map(s => s.trim()).filter(Boolean),
      concentration: form.concentration,
      indication: form.indication,
      saudiPriceSR: form.saudiPriceSR === '' ? null : parseFloat(form.saudiPriceSR),
      alternatives: form.alternatives.split('،').map(s => s.trim()).filter(Boolean),
      notes: form.notes,
    });
  };

  return (
    <div className="bg-slate-900 border border-violet-600/40 rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-violet-300">تحرير: {med.genericName}</h3>
        <button onClick={onCancel} className="p-1 text-slate-500 hover:text-slate-300"><X className="w-4 h-4" /></button>
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">الأسماء التجارية (افصل بـ ،)</label>
        <input value={form.brandNames} onChange={set('brandNames')} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">التركيز</label>
        <input value={form.concentration} onChange={set('concentration')} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">الاستطباب</label>
        <textarea value={form.indication} onChange={set('indication')} rows={2} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">السعر التقريبي (ر.س) — اتركه فارغاً إن كان متغيراً</label>
        <input type="number" value={form.saudiPriceSR} onChange={set('saudiPriceSR')} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">البدائل (افصل بـ ،)</label>
        <textarea value={form.alternatives} onChange={set('alternatives')} rows={2} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">ملاحظة سريرية (اختياري)</label>
        <textarea value={form.notes} onChange={set('notes')} rows={2} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={handleSave} className="flex-1 bg-cyan-600 text-white text-xs font-semibold py-2.5 rounded-lg">حفظ</button>
        <button onClick={onCancel} className="flex-1 bg-slate-800 text-slate-300 text-xs font-medium py-2.5 rounded-lg">إلغاء</button>
      </div>
    </div>
  );
}

function MedDetail({ med: baseMed, onBack, onOpenPrescription }) {
  const { editMode } = useEditMode();
  const { merged: med, isEdited, save, loaded } = useContentOverride(baseMed.id, baseMed);
  const [isEditing, setIsEditing] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(true);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInputRef = useRef(null);
  const linkedRx = useMemo(() => getPrescriptionsUsingMedication(baseMed.id), [baseMed.id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [fav, savedNote, photo] = await Promise.all([
        isFavorite('medication', baseMed.id),
        getClinicalNote('medication', baseMed.id),
        getMediaAsset(baseMed.id),
      ]);
      if (!cancelled) { setFavorited(fav); setNote(savedNote); setPhotoUrl(photo); }
    })();
    trackRecentItem('meds', baseMed.genericName, baseMed.id);
    return () => { cancelled = true; };
  }, [baseMed.id, baseMed.genericName]);

  const handleToggleFavorite = async () => {
    const newState = await toggleFavorite('medication', baseMed.id, baseMed.genericName);
    setFavorited(newState);
  };
  const handleNoteBlur = async () => {
    await saveClinicalNote('medication', baseMed.id, note);
    setNoteSaved(true);
  };
  const handleSaveEdit = async (fields) => {
    await save(fields);
    setIsEditing(false);
  };
  const handlePhotoChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const resized = await resizeImageFile(file);
      await saveMediaAsset(baseMed.id, resized);
      setPhotoUrl(resized);
    } catch {
      // silently ignore — worst case the photo just doesn't update
    } finally {
      setPhotoBusy(false);
    }
  };
  const handleDeletePhoto = async () => {
    await deleteMediaAsset(baseMed.id);
    setPhotoUrl(null);
  };

  if (isEditing) {
    return (
      <div className="space-y-4">
        <button onClick={() => setIsEditing(false)} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-3.5 h-3.5" /> رجوع
        </button>
        <MedEditForm med={med} onSave={handleSaveEdit} onCancel={() => setIsEditing(false)} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
        <ChevronLeft className="w-3.5 h-3.5" /> رجوع للقائمة
      </button>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="relative w-full h-40 rounded-xl overflow-hidden bg-slate-800/60 border border-slate-700">
          {photoUrl ? (
            <img src={photoUrl} alt={med.genericName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full border border-dashed border-slate-700 flex items-center justify-center gap-2 text-slate-600">
              <ImageIcon className="w-5 h-5" />
              <span className="text-xs">لا توجد صورة بعد</span>
            </div>
          )}
          <div className="absolute bottom-2 left-2 right-2 flex gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={photoBusy}
              className="flex-1 flex items-center justify-center gap-1.5 bg-slate-950/80 backdrop-blur border border-slate-700 text-slate-200 text-[11px] font-medium py-2 rounded-lg"
            >
              <Camera className="w-3.5 h-3.5" />
              {photoBusy ? 'جارٍ الحفظ...' : photoUrl ? 'تغيير الصورة' : 'إضافة صورة'}
            </button>
            {photoUrl && (
              <button
                onClick={handleDeletePhoto}
                className="flex items-center justify-center gap-1.5 bg-slate-950/80 backdrop-blur border border-rose-900 text-rose-400 text-[11px] font-medium py-2 px-3 rounded-lg"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoChosen} className="hidden" />
        </div>

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-100">{med.genericName}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{med.concentration} — {med.company}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {editMode && (
              <button onClick={() => setIsEditing(true)} className="p-2 rounded-lg bg-violet-500/10 border border-violet-600/40 text-violet-300">
                <Pencil className="w-4 h-4" />
              </button>
            )}
            <button onClick={handleToggleFavorite} className="p-2">
              <Star className={`w-5 h-5 ${favorited ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-500">الأسماء التجارية: <span className="text-slate-300">{med.brandNames.join('، ')}</span></p>

        <p className="text-sm text-slate-200 bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
          <strong className="text-cyan-400">الاستطباب: </strong>{med.indication}
        </p>

        {med.notes && (
          <p className="text-xs text-amber-300/90 bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl">
            {med.notes}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className={`flex items-center gap-1 ${availabilityColor[med.availability]}`}>
            <CheckCircle2 className="w-3.5 h-3.5" /> {med.availability}
          </span>
          <span className="flex items-center gap-1 text-slate-500"><Tag className="w-3 h-3" /> {med.drugClass}</span>
          <span className="flex items-center gap-1 text-slate-500"><Layers className="w-3 h-3" /> {med.type}</span>
          {med.saudiPriceSR != null && <span className="text-emerald-400 font-medium">{med.saudiPriceSR} ر.س</span>}
        </div>

        {med.alternatives?.length > 0 && (
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-800">البدائل: {med.alternatives.join('، ')}</p>
        )}

        {loaded && (
          <ClinicalStatusBadge itemId={med.id} source={med.evidenceSource} edited={isEdited} />
        )}
      </div>

      {med.linkedDiseases?.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h3 className="text-xs font-semibold text-slate-400 mb-2">الحالات المرتبطة</h3>
          <div className="flex flex-wrap gap-1.5">
            {med.linkedDiseases.map(d => (
              <span key={d} className="text-[11px] bg-slate-800 text-slate-300 px-2.5 py-1 rounded-full">{d}</span>
            ))}
          </div>
        </div>
      )}

      {linkedRx.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h3 className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> مستخدم في وصفات
          </h3>
          <div className="space-y-1.5">
            {linkedRx.map(rx => (
              <button
                key={rx.id}
                onClick={() => onOpenPrescription?.(rx.id)}
                className="w-full text-right text-xs text-cyan-400 hover:text-cyan-300 bg-slate-950/50 px-3 py-2 rounded-lg"
              >
                {rx.diagnosis}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
          <StickyNote className="w-3.5 h-3.5" /> ملاحظتك الشخصية
        </h3>
        <textarea
          value={note}
          onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }}
          onBlur={handleNoteBlur}
          placeholder="أضف ملاحظة سريرية شخصية عن هذا الدواء..."
          rows={3}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-600/60 resize-none"
        />
        {!noteSaved && <p className="text-[10px] text-slate-500">يُحفظ تلقائياً عند مغادرة الحقل...</p>}
      </div>
    </div>
  );
}

export default function SaudiMedsAtlas({ onBack, initialQuery = '', onOpenPrescription }) {
  const [query, setQuery] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState(null);
  const [classFilter, setClassFilter] = useState(null);
  const [sheetMode, setSheetMode] = useState(null);
  const [activeMed, setActiveMed] = useState(null);

  useEffect(() => { setQuery(initialQuery); }, [initialQuery]);

  const filtered = useMemo(() => {
    return saudiOphthoMeds.filter(med => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || [med.genericName, ...med.brandNames, med.indication]
        .some(field => field.toLowerCase().includes(q));
      const matchesType = !typeFilter || med.type === typeFilter;
      const matchesClass = !classFilter || med.drugClass === classFilter;
      return matchesQuery && matchesType && matchesClass;
    });
  }, [query, typeFilter, classFilter]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col" dir="rtl">
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={activeMed ? () => setActiveMed(null) : onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-emerald-500/10 rounded-lg">
          <Pill className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">أدوية السعودية</h1>
          <p className="text-[11px] text-slate-500">
            {activeMed ? activeMed.genericName : `${filtered.length} من ${saudiOphthoMeds.length} دواء (عيّنة تجريبية)`}
          </p>
        </div>
      </header>

      {!activeMed && (
        <div className="p-4 bg-slate-900/40 border-b border-slate-800/60">
          <div className="relative">
            <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="بحث بالاسم العلمي أو التجاري أو الاستطباب..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition"
            />
          </div>
        </div>
      )}

      <main className="flex-1 p-4 pb-4 max-w-2xl mx-auto w-full space-y-3 overflow-y-auto">
        {activeMed ? (
          <MedDetail med={activeMed} onBack={() => setActiveMed(null)} onOpenPrescription={onOpenPrescription} />
        ) : (
          <>
            {filtered.map(med => <MedListCard key={med.id} med={med} onOpen={setActiveMed} />)}
            {filtered.length === 0 && <p className="text-center text-sm text-slate-500 py-12">لا توجد نتائج مطابقة</p>}
          </>
        )}
      </main>

      {!activeMed && (
        <nav className="sticky bottom-0 bg-slate-900 border-t border-slate-800 flex divide-x divide-x-reverse divide-slate-800">
          <button onClick={() => setSheetMode('type')} className="flex-1 py-3.5 text-sm font-medium text-slate-300 active:bg-slate-800">
            الشكل {typeFilter ? `(${typeFilter})` : ''}
          </button>
          <button onClick={() => setSheetMode('class')} className="flex-1 py-3.5 text-sm font-medium text-slate-300 active:bg-slate-800">
            التصنيف {classFilter ? `(${classFilter})` : ''}
          </button>
        </nav>
      )}

      {sheetMode && (
        <FilterSheet
          mode={sheetMode}
          options={sheetMode === 'type' ? MED_TYPES : MED_CLASSES}
          activeValue={sheetMode === 'type' ? typeFilter : classFilter}
          onSelect={sheetMode === 'type' ? setTypeFilter : setClassFilter}
          onClose={() => setSheetMode(null)}
        />
      )}
    </div>
  );
}
