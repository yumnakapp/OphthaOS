import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText, ChevronLeft, Search, Clock, Star, StickyNote, Pill, Pencil, X,
  Stethoscope, ClipboardList, HelpCircle, MessageCircle,
} from 'lucide-react';
import { PRESCRIPTIONS } from './Data_Prescriptions';
import { getMedicationById } from './Data_Medications';
import { isFavorite, toggleFavorite, getClinicalNote, saveClinicalNote, trackRecentItem } from './Core_Database';
import { useContentOverride } from './Core_UseContentOverride';
import { useEditMode } from './Core_EditModeContext';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

const ROLE_LABELS = {
  firstLine: { label: 'خط أول', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
  alternative: { label: 'بديل', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  adjunct: { label: 'مكمّل', color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10' },
};

const PRESENTATION_LABELS = {
  redEye: 'العين الحمراء',
  eyePain: 'ألم العين',
  wateryEye: 'دماع وإفرازات',
  itchyEye: 'حكة وحساسية',
  glaucomaFollowUp: 'متابعة الجلوكوما',
};

function RxLineCard({ line, onOpenMedication }) {
  const med = line.medicationId ? getMedicationById(line.medicationId) : null;
  const style = ROLE_LABELS[line.role];
  const name = med?.genericName ?? line.freeText;

  return (
    <div className="bg-slate-950/50 border border-slate-800/60 rounded-xl p-3.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => med && onOpenMedication?.(med.genericName)}
          className={`text-sm font-semibold text-right ${med ? 'text-slate-100 hover:text-cyan-300 underline decoration-dotted' : 'text-slate-300'}`}
        >
          {name}
        </button>
        <span className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full border font-medium ${style.color}`}>
          {style.label}
        </span>
      </div>
      {(line.dose || line.frequency || line.duration) && (
        <p className="text-xs text-slate-400">
          {[line.dose, line.frequency, line.duration].filter(Boolean).join(' — ')}
        </p>
      )}
      {line.note && <p className="text-[11px] text-slate-500 italic">{line.note}</p>}
    </div>
  );
}

function BulletSection({ icon: Icon, label, items, color = 'text-slate-400', bullet = '—' }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className={`text-[11px] font-semibold flex items-center gap-1.5 ${color}`}>
        <Icon className="w-3.5 h-3.5" /> {label}
      </p>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="text-xs text-slate-300 leading-relaxed flex gap-2">
            <span className="text-slate-600 shrink-0">{bullet}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RxEditForm({ rx, onSave, onCancel }) {
  const [lines, setLines] = useState(rx.lines.map(l => ({ ...l })));
  const [followUp, setFollowUp] = useState(rx.followUp);
  const [symptoms, setSymptoms] = useState((rx.symptoms || []).join('\n'));
  const [signs, setSigns] = useState((rx.signs || []).join('\n'));
  const [relevantHistory, setRelevantHistory] = useState((rx.relevantHistory || []).join('\n'));
  const [patientCounseling, setPatientCounseling] = useState((rx.patientCounseling || []).join('\n'));

  const updateLine = (index, key, value) => {
    setLines(prev => prev.map((l, i) => i === index ? { ...l, [key]: value } : l));
  };

  const splitLines = (text) => text.split('\n').map(s => s.trim()).filter(Boolean);

  const handleSave = () => onSave({
    lines, followUp,
    symptoms: splitLines(symptoms),
    signs: splitLines(signs),
    relevantHistory: splitLines(relevantHistory),
    patientCounseling: splitLines(patientCounseling),
  });

  return (
    <div className="bg-slate-900 border border-violet-600/40 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-violet-300">تحرير: {rx.diagnosis}</h3>
        <button onClick={onCancel} className="p-1 text-slate-500 hover:text-slate-300"><X className="w-4 h-4" /></button>
      </div>
      <p className="text-[10.5px] text-slate-500 -mt-2">
        اسم الدواء والدور (خط أول/بديل/مكمّل) ثابتان للحفاظ على الربط مع أطلس الأدوية — الجرعة والتكرار والمدة والملاحظة قابلة للتعديل.
      </p>

      <div className="space-y-3 border-b border-slate-800 pb-4">
        <p className="text-[11px] font-semibold text-slate-400">الصورة السريرية (سطر واحد لكل نقطة)</p>
        <div>
          <label className="text-[10.5px] text-slate-500 block mb-1">الأعراض (Symptoms)</label>
          <textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} rows={3}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
        </div>
        <div>
          <label className="text-[10.5px] text-slate-500 block mb-1">العلامات الفحصية (Signs)</label>
          <textarea value={signs} onChange={(e) => setSigns(e.target.value)} rows={3}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
        </div>
        <div>
          <label className="text-[10.5px] text-slate-500 block mb-1">أسئلة تاريخ مرضي</label>
          <textarea value={relevantHistory} onChange={(e) => setRelevantHistory(e.target.value)} rows={3}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
        </div>
        <div>
          <label className="text-[10.5px] text-slate-500 block mb-1">توصيات للمريض (Counseling)</label>
          <textarea value={patientCounseling} onChange={(e) => setPatientCounseling(e.target.value)} rows={3}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
        </div>
      </div>

      {lines.map((line, i) => {
        const med = line.medicationId ? getMedicationById(line.medicationId) : null;
        const name = med?.genericName ?? line.freeText;
        return (
          <div key={i} className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">{name}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${ROLE_LABELS[line.role].color}`}>
                {ROLE_LABELS[line.role].label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input placeholder="الجرعة" value={line.dose || ''} onChange={(e) => updateLine(i, 'dose', e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-200" />
              <input placeholder="التكرار" value={line.frequency || ''} onChange={(e) => updateLine(i, 'frequency', e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-200" />
              <input placeholder="المدة" value={line.duration || ''} onChange={(e) => updateLine(i, 'duration', e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-200" />
            </div>
            <input placeholder="ملاحظة (اختياري)" value={line.note || ''} onChange={(e) => updateLine(i, 'note', e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-200" />
          </div>
        );
      })}

      <div>
        <label className="text-[11px] text-slate-500 block mb-1">المتابعة</label>
        <input value={followUp} onChange={(e) => setFollowUp(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200" />
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={handleSave} className="flex-1 bg-cyan-600 text-white text-xs font-semibold py-2.5 rounded-lg">حفظ</button>
        <button onClick={onCancel} className="flex-1 bg-slate-800 text-slate-300 text-xs font-medium py-2.5 rounded-lg">إلغاء</button>
      </div>
    </div>
  );
}

function PrescriptionDetail({ rx: baseRx, onBack, onOpenMedication }) {
  const { editMode } = useEditMode();
  const { merged: rx, isEdited, save, loaded } = useContentOverride(baseRx.id, baseRx);
  const [isEditing, setIsEditing] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [fav, savedNote] = await Promise.all([
        isFavorite('prescription', baseRx.id),
        getClinicalNote('prescription', baseRx.id),
      ]);
      if (!cancelled) { setFavorited(fav); setNote(savedNote); }
    })();
    trackRecentItem('prescriptions', baseRx.diagnosis, baseRx.id);
    return () => { cancelled = true; };
  }, [baseRx.id, baseRx.diagnosis]);

  const handleToggleFavorite = async () => {
    setFavorited(await toggleFavorite('prescription', baseRx.id, baseRx.diagnosis));
  };
  const handleNoteBlur = async () => {
    await saveClinicalNote('prescription', baseRx.id, note);
    setNoteSaved(true);
  };
  const handleSaveEdit = async (fields) => {
    await save(fields);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="space-y-4">
        <button onClick={() => setIsEditing(false)} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-3.5 h-3.5" /> رجوع
        </button>
        <RxEditForm rx={rx} onSave={handleSaveEdit} onCancel={() => setIsEditing(false)} />
      </div>
    );
  }

  const grouped = ['firstLine', 'alternative', 'adjunct'].map(role => ({
    role, lines: rx.lines.filter(l => l.role === role),
  })).filter(g => g.lines.length > 0);

  const hasClinicalPicture = (rx.symptoms?.length || rx.signs?.length || rx.relevantHistory?.length);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
        <ChevronLeft className="w-3.5 h-3.5" /> رجوع للقائمة
      </button>

      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <h2 className="text-lg font-bold text-slate-100">{rx.diagnosis}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{rx.diagnosisEn}</p>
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

      {hasClinicalPicture && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">الصورة السريرية</p>
          <BulletSection icon={MessageCircle} label="الأعراض (Symptoms)" items={rx.symptoms} color="text-amber-400" />
          <BulletSection icon={Stethoscope} label="العلامات الفحصية (Signs)" items={rx.signs} color="text-cyan-400" />
          <BulletSection icon={HelpCircle} label="أسئلة تاريخ مرضي مهمة" items={rx.relevantHistory} color="text-violet-400" />
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        {grouped.map(g => (
          <div key={g.role} className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-500">{ROLE_LABELS[g.role].label}</p>
            <div className="space-y-2">
              {g.lines.map((line, i) => (
                <RxLineCard key={i} line={line} onOpenMedication={onOpenMedication} />
              ))}
            </div>
          </div>
        ))}

        <div className="flex items-start gap-2 bg-slate-800/50 rounded-xl p-3">
          <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-slate-300 mb-0.5">المتابعة</p>
            <p className="text-xs text-slate-400">{rx.followUp}</p>
          </div>
        </div>

        {loaded && (
          <ClinicalStatusBadge itemId={rx.id} source={rx.evidenceSource} edited={isEdited} />
        )}
      </div>

      {rx.patientCounseling?.length > 0 && (
        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5 space-y-3">
          <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" /> توصيات للمريض (Counseling)
          </p>
          <ul className="space-y-2">
            {rx.patientCounseling.map((item, i) => (
              <li key={i} className="text-xs text-slate-200 leading-relaxed flex gap-2">
                <span className="text-emerald-500 shrink-0">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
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
          placeholder={rx.clinicalNotesPlaceholder}
          rows={3}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-600/60 resize-none"
        />
        {!noteSaved && <p className="text-[10px] text-slate-500">يُحفظ تلقائياً عند مغادرة الحقل...</p>}
      </div>
    </div>
  );
}

function RxListCard({ rx, onOpen }) {
  const firstLine = rx.lines.find(l => l.role === 'firstLine');
  const firstLineMed = firstLine?.medicationId ? getMedicationById(firstLine.medicationId) : null;
  return (
    <button
      onClick={() => onOpen(rx)}
      className="w-full text-right bg-slate-900 border border-slate-800 hover:border-slate-700 p-4 rounded-2xl transition space-y-1.5"
    >
      <h3 className="text-sm font-bold text-slate-100">{rx.diagnosis}</h3>
      <p className="text-[11px] text-slate-500">{rx.diagnosisEn}</p>
      {firstLineMed && (
        <p className="text-xs text-cyan-400 flex items-center gap-1">
          <Pill className="w-3 h-3" /> خط أول: {firstLineMed.genericName}
        </p>
      )}
    </button>
  );
}

export default function PrescriptionLibrary({ onBack, initialFocusId = null, onOpenMedication }) {
  const [query, setQuery] = useState('');
  const [presentationFilter, setPresentationFilter] = useState(null);
  const [activeRx, setActiveRx] = useState(null);

  useEffect(() => {
    if (initialFocusId) {
      const rx = PRESCRIPTIONS.find(r => r.id === initialFocusId);
      if (rx) setActiveRx(rx);
    }
  }, [initialFocusId]);

  const presentationTags = useMemo(
    () => [...new Set(PRESCRIPTIONS.flatMap(rx => rx.presentationTags))],
    []
  );

  const filtered = useMemo(() => {
    return PRESCRIPTIONS.filter(rx => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || [rx.diagnosis, rx.diagnosisEn].some(f => f.toLowerCase().includes(q));
      const matchesTag = !presentationFilter || rx.presentationTags.includes(presentationFilter);
      return matchesQuery && matchesTag;
    });
  }, [query, presentationFilter]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col" dir="rtl">
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={activeRx ? () => setActiveRx(null) : onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-cyan-500/10 rounded-lg">
          <FileText className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">مكتبة الوصفات</h1>
          <p className="text-[11px] text-slate-500">
            {activeRx ? activeRx.diagnosisEn : `${filtered.length} من ${PRESCRIPTIONS.length} قالب (عيّنة تجريبية)`}
          </p>
        </div>
      </header>

      {!activeRx && (
        <div className="p-4 bg-slate-900/40 border-b border-slate-800/60 space-y-3">
          <div className="relative">
            <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="بحث بالتشخيص..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setPresentationFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${!presentationFilter ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
            >
              الكل
            </button>
            {presentationTags.map(tag => (
              <button
                key={tag}
                onClick={() => setPresentationFilter(tag)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${presentationFilter === tag ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
              >
                {PRESENTATION_LABELS[tag] ?? tag}
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="flex-1 p-4 pb-8 max-w-2xl mx-auto w-full space-y-3 overflow-y-auto">
        {activeRx ? (
          <PrescriptionDetail rx={activeRx} onBack={() => setActiveRx(null)} onOpenMedication={onOpenMedication} />
        ) : (
          <>
            {filtered.map(rx => <RxListCard key={rx.id} rx={rx} onOpen={setActiveRx} />)}
            {filtered.length === 0 && <p className="text-center text-sm text-slate-500 py-12">لا توجد نتائج مطابقة</p>}
          </>
        )}
      </main>
    </div>
  );
}
