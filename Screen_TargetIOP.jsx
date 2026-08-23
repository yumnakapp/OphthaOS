import React, { useMemo, useState } from 'react';
import { Gauge, AlertTriangle, CheckCircle2, TrendingDown, Clock, ChevronLeft, Pencil, X, RotateCcw } from 'lucide-react';
import { useContentOverride } from './Core_UseContentOverride';
import { useEditMode } from './Core_EditModeContext';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

/* =========================================================================
   TYPES (JSDoc for editor hints — convert to .ts if the project uses TS)
   =========================================================================
   DiagnosisStage: 'oht' | 'suspect' | 'ntg' | 'mild' | 'moderate' | 'severe'
   FieldStatus:    'normal' | 'early' | 'moderate' | 'severe'
   OctStatus:      'stable' | 'progressing' | 'unknown'
   RiskFactorKey:  'progression' | 'familyHistorySevere' | 'thinCCT' |
                   'pxf' | 'highMyopia' | 'youngAge' | 'vasospastic' | 'poorAdherence'
   ========================================================================= */

// ---------------------------------------------------------------------------
// 1. CLINICAL REFERENCE DATA (labels/notes — display only, not editable text)
// ---------------------------------------------------------------------------

const DIAGNOSIS_STAGES = [
  { key: 'oht', label: 'ارتفاع ضغط العين (OHT)',
    note: 'العلاج اختياري — يعتمد على عوامل الخطورة (OHTS Risk Calculator)' },
  { key: 'suspect', label: 'مشتبه بالجلوكوما',
    note: 'راقب أولاً ما لم توجد عوامل خطورة عالية أو تقدم موثق' },
  { key: 'ntg', label: 'جلوكوما الضغط الطبيعي (NTG)',
    note: 'CNTGS: خفض 30% يقلل التقدم حتى مع ضغط أساسي طبيعي' },
  { key: 'mild', label: 'جلوكوما مبكرة (Mild)',
    note: 'MD أفضل من -6dB — هدف تقليدي ٢٥٪ من الأساس' },
  { key: 'moderate', label: 'جلوكوما متوسطة (Moderate)',
    note: 'MD من -6 إلى -12dB — هدف أكثر صرامة' },
  { key: 'severe', label: 'جلوكوما متقدمة (Severe)',
    note: 'MD أسوأ من -12dB — خطر فقدان الرؤية المركزية، اعتبر جراحة مبكرة' },
];

const FIELD_STATUS = [
  { key: 'normal', label: 'سليم' },
  { key: 'early', label: 'تلف مبكر' },
  { key: 'moderate', label: 'تلف متوسط' },
  { key: 'severe', label: 'تلف شديد' },
];

const OCT_STATUS = [
  { key: 'stable', label: 'مستقر', interval: null },
  { key: 'progressing', label: 'تقدم موثق (OCT/VF)', interval: 'شهري ١-٣' },
  { key: 'unknown', label: 'غير معروف / أول زيارة', interval: null },
];

const RISK_FACTORS = [
  { key: 'familyHistorySevere', label: 'تاريخ عائلي لعمى بسبب الجلوكوما' },
  { key: 'thinCCT', label: 'قرنية رقيقة (CCT < 520µm)' },
  { key: 'pxf', label: 'تقشر كاذب (PXF/PDS)' },
  { key: 'highMyopia', label: 'قصر نظر شديد' },
  { key: 'youngAge', label: 'عمر < 50 (متوسط عمر متوقع طويل)' },
  { key: 'vasospastic', label: 'صداع نصفي / ظاهرة رينو' },
  { key: 'poorAdherence', label: 'التزام ضعيف متوقع بالعلاج' },
];

const EVIDENCE_SOURCE = 'AAO Preferred Practice Pattern — Primary Open-Angle Glaucoma, 2020 · European Glaucoma Society Guidelines, 5th Ed. — principles, not a validated calculator';

// ---------------------------------------------------------------------------
// 2. DEFAULT CALCULATION PARAMETERS (the numbers that actually drive the
//    recommendation — this is what Edit Mode exposes, so the doctor can see
//    and adjust the exact logic instead of trusting an opaque result).
// ---------------------------------------------------------------------------

const IOP_PARAM_DEFAULTS = {
  stages: {
    oht:      { baseReduction: 20, absoluteCap: null },
    suspect:  { baseReduction: 20, absoluteCap: null },
    ntg:      { baseReduction: 30, absoluteCap: null },
    mild:     { baseReduction: 25, absoluteCap: 18 },
    moderate: { baseReduction: 32, absoluteCap: 15 },
    severe:   { baseReduction: 40, absoluteCap: 12 },
  },
  fields: { normal: 0, early: 2, moderate: 5, severe: 8 },
  oct: { stable: 0, progressing: 10, unknown: 3 },
  risks: {
    familyHistorySevere: 3, thinCCT: 4, pxf: 4, highMyopia: 2,
    youngAge: 3, vasospastic: 2, poorAdherence: 2,
  },
};

// ---------------------------------------------------------------------------
// 3. CALCULATION ENGINE — reads live parameters (defaults merged with any
//    doctor-saved override) rather than hardcoded numbers.
// ---------------------------------------------------------------------------

function calculateTargetIOP({ baselineIOP, stageKey, fieldKey, octKey, riskKeys }, params) {
  const stageDef = DIAGNOSIS_STAGES.find(s => s.key === stageKey) ?? DIAGNOSIS_STAGES[0];
  const stageParams = params.stages[stageKey] ?? params.stages.mild;
  const fieldWeight = params.fields[fieldKey] ?? 0;
  const octWeight = params.oct[octKey] ?? 0;
  const riskWeight = riskKeys.reduce((sum, key) => sum + (params.risks[key] ?? 0), 0);

  const additionalReduction = fieldWeight + octWeight + riskWeight;
  const totalReductionPct = Math.min(stageParams.baseReduction + additionalReduction, 55); // clinical ceiling

  const rawTarget = baselineIOP * (1 - totalReductionPct / 100);
  const targetHigh = stageParams.absoluteCap ? Math.min(rawTarget, stageParams.absoluteCap) : rawTarget;
  const targetLow = Math.max(targetHigh - 3, 6); // 3mmHg working band, floor at 6

  let urgency = 'روتيني', urgencyColor = 'emerald', followUp = '٦-١٢ شهر';
  if (octKey === 'progressing' || stageKey === 'severe') {
    urgency = 'عاجل'; urgencyColor = 'rose'; followUp = '٤-٦ أسابيع بعد تعديل العلاج';
  } else if (stageKey === 'moderate' || riskWeight >= 6 || fieldKey === 'moderate') {
    urgency = 'متوسط الأولوية'; urgencyColor = 'amber'; followUp = '٣ أشهر';
  } else if (stageKey === 'mild' || fieldKey === 'early') {
    urgency = 'منتظم'; urgencyColor = 'cyan'; followUp = '٤-٦ أشهر';
  }

  let therapyTier = 'مراقبة بدون علاج، أعد التقييم خلال ٦-١٢ شهر';
  if (stageKey !== 'suspect' && stageKey !== 'oht') {
    if (totalReductionPct <= 25) therapyTier = 'برستاجلاندين أحادي (خط أول)';
    else if (totalReductionPct <= 35) therapyTier = 'علاج مركب (برستاجلاندين + بيتا بلوكر أو CAI)، فكر بـ SLT';
    else therapyTier = 'علاج مركب أقصى + إحالة جراحية مبكرة (SLT/MIGS/Trab)';
  } else if (riskWeight >= 6) {
    therapyTier = 'فكر بعلاج وقائي أو SLT حسب OHTS Risk Calculator';
  }

  const octDef = OCT_STATUS.find(o => o.key === octKey);

  return {
    stageDef, totalReductionPct,
    targetLow: Math.round(targetLow * 10) / 10,
    targetHigh: Math.round(targetHigh * 10) / 10,
    urgency, urgencyColor, followUp, therapyTier,
    octIntervalOverride: octDef?.interval ?? null,
  };
}

// ---------------------------------------------------------------------------
// 4. UI COMPONENTS
// ---------------------------------------------------------------------------

const colorMap = {
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' },
  amber:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   text: 'text-amber-400' },
  rose:    { bg: 'bg-rose-500/10',    border: 'border-rose-500/20',    text: 'text-rose-400' },
  cyan:    { bg: 'bg-cyan-500/10',    border: 'border-cyan-500/20',    text: 'text-cyan-400' },
};

function Chip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition text-right
        ${active
          ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'}`}
    >
      {label}
    </button>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-slate-400 tracking-wide px-1">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function IOPStepper({ value, onChange }) {
  return (
    <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
      <button onClick={() => onChange(Math.max(6, value - 1))}
        className="w-9 h-9 rounded-lg bg-slate-800 text-slate-200 text-lg font-bold flex items-center justify-center active:bg-slate-700">−</button>
      <div className="text-center">
        <div className="text-2xl font-bold text-slate-100 tabular-nums">{value}</div>
        <div className="text-[10px] text-slate-500">mmHg — الضغط الحالي/الأساسي</div>
      </div>
      <button onClick={() => onChange(Math.min(50, value + 1))}
        className="w-9 h-9 rounded-lg bg-slate-800 text-slate-200 text-lg font-bold flex items-center justify-center active:bg-slate-700">+</button>
    </div>
  );
}

function NumInput({ value, onChange, placeholder }) {
  return (
    <input
      type="number"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : parseFloat(e.target.value))}
      placeholder={placeholder}
      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 text-center"
    />
  );
}

function ParamsEditForm({ params, onSave, onCancel, onResetDefaults }) {
  const [draft, setDraft] = useState(JSON.parse(JSON.stringify(params)));

  const setStage = (key, field, val) => setDraft(prev => ({
    ...prev, stages: { ...prev.stages, [key]: { ...prev.stages[key], [field]: val } },
  }));
  const setSimple = (group, key, val) => setDraft(prev => ({
    ...prev, [group]: { ...prev[group], [key]: val ?? 0 },
  }));

  return (
    <div className="bg-slate-900 border border-violet-600/40 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-violet-300">تحرير معاملات الحساب</h3>
        <button onClick={onCancel} className="p-1 text-slate-500 hover:text-slate-300"><X className="w-4 h-4" /></button>
      </div>
      <p className="text-[10.5px] text-slate-500 leading-relaxed">
        هذي بالضبط الأرقام اللي تحدد التوصية. تعديلها يُعتبر تغييراً بمنطق العلاج — الحالة السريرية سترجع "Draft" تلقائياً.
      </p>

      <div>
        <p className="text-[11px] font-semibold text-slate-400 mb-2">نسبة التخفيض الأساسية (%) والحد الأقصى للضغط (mmHg) — لكل مرحلة</p>
        <div className="space-y-1.5">
          {DIAGNOSIS_STAGES.map(s => (
            <div key={s.key} className="grid grid-cols-3 gap-2 items-center">
              <span className="text-[11px] text-slate-400 truncate">{s.label}</span>
              <NumInput value={draft.stages[s.key].baseReduction} onChange={(v) => setStage(s.key, 'baseReduction', v ?? 0)} placeholder="% تخفيض" />
              <NumInput value={draft.stages[s.key].absoluteCap} onChange={(v) => setStage(s.key, 'absoluteCap', v)} placeholder="حد أقصى" />
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-semibold text-slate-400 mb-2">وزن إضافي (%) حسب حالة الساحة البصرية</p>
        <div className="grid grid-cols-2 gap-2">
          {FIELD_STATUS.map(f => (
            <div key={f.key} className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 flex-1 truncate">{f.label}</span>
              <div className="w-16"><NumInput value={draft.fields[f.key]} onChange={(v) => setSimple('fields', f.key, v)} /></div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-semibold text-slate-400 mb-2">وزن إضافي (%) حسب تقدم OCT</p>
        <div className="grid grid-cols-2 gap-2">
          {OCT_STATUS.map(o => (
            <div key={o.key} className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 flex-1 truncate">{o.label}</span>
              <div className="w-16"><NumInput value={draft.oct[o.key]} onChange={(v) => setSimple('oct', o.key, v)} /></div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-semibold text-slate-400 mb-2">وزن إضافي (%) لكل عامل خطورة</p>
        <div className="grid grid-cols-2 gap-2">
          {RISK_FACTORS.map(r => (
            <div key={r.key} className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 flex-1 truncate">{r.label}</span>
              <div className="w-16"><NumInput value={draft.risks[r.key]} onChange={(v) => setSimple('risks', r.key, v)} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={() => onSave(draft)} className="flex-1 bg-cyan-600 text-white text-xs font-semibold py-2.5 rounded-lg">حفظ</button>
        <button onClick={onCancel} className="flex-1 bg-slate-800 text-slate-300 text-xs font-medium py-2.5 rounded-lg">إلغاء</button>
        <button onClick={onResetDefaults} className="p-2.5 bg-slate-800 text-slate-400 rounded-lg" title="استعادة القيم الافتراضية">
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function TargetIOPEngine({ onBack }) {
  const { editMode } = useEditMode();
  const { merged: params, isEdited, save, reset, loaded } = useContentOverride('iop-engine', IOP_PARAM_DEFAULTS);
  const [isEditingParams, setIsEditingParams] = useState(false);

  const [baselineIOP, setBaselineIOP] = useState(22);
  const [stageKey, setStageKey] = useState('mild');
  const [fieldKey, setFieldKey] = useState('early');
  const [octKey, setOctKey] = useState('stable');
  const [riskKeys, setRiskKeys] = useState([]);

  const toggleRisk = (key) => {
    setRiskKeys(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const result = useMemo(
    () => calculateTargetIOP({ baselineIOP, stageKey, fieldKey, octKey, riskKeys }, params),
    [baselineIOP, stageKey, fieldKey, octKey, riskKeys, params]
  );

  const colors = colorMap[result.urgencyColor];

  const handleSaveParams = async (draft) => {
    await save(draft);
    setIsEditingParams(false);
  };
  const handleResetDefaults = async () => {
    await reset();
    setIsEditingParams(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <div className="p-2 bg-amber-500/10 rounded-lg">
          <Gauge className="w-5 h-5 text-amber-400" />
        </div>
        <div className="flex-1">
          <h1 className="text-sm font-semibold">محرك ضغط العين المستهدف</h1>
          <p className="text-[11px] text-slate-500">Target IOP & Glaucoma Risk Engine</p>
        </div>
        {editMode && !isEditingParams && (
          <button onClick={() => setIsEditingParams(true)} className="p-2 rounded-lg bg-violet-500/10 border border-violet-600/40 text-violet-300 shrink-0">
            <Pencil className="w-4 h-4" />
          </button>
        )}
      </header>

      <main className="p-4 pb-28 max-w-2xl mx-auto space-y-5">

        {isEditingParams ? (
          <ParamsEditForm params={params} onSave={handleSaveParams} onCancel={() => setIsEditingParams(false)} onResetDefaults={handleResetDefaults} />
        ) : (
          <>
            <IOPStepper value={baselineIOP} onChange={setBaselineIOP} />

            <Section title="مرحلة المرض">
              {DIAGNOSIS_STAGES.map(s => (
                <Chip key={s.key} label={s.label} active={stageKey === s.key} onClick={() => setStageKey(s.key)} />
              ))}
            </Section>

            <Section title="حالة الساحة البصرية (VF)">
              {FIELD_STATUS.map(f => (
                <Chip key={f.key} label={f.label} active={fieldKey === f.key} onClick={() => setFieldKey(f.key)} />
              ))}
            </Section>

            <Section title="تقدم OCT / الساحة البصرية">
              {OCT_STATUS.map(o => (
                <Chip key={o.key} label={o.label} active={octKey === o.key} onClick={() => setOctKey(o.key)} />
              ))}
            </Section>

            <Section title="عوامل الخطورة الإضافية (اختر كل ما ينطبق)">
              {RISK_FACTORS.map(r => (
                <Chip key={r.key} label={r.label} active={riskKeys.includes(r.key)} onClick={() => toggleRisk(r.key)} />
              ))}
            </Section>

            {/* RESULT CARD */}
            <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">الضغط المستهدف الموصى به</span>
                <span className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium ${colors.bg} ${colors.border} ${colors.text}`}>
                  <AlertTriangle className="w-3 h-3" /> {result.urgency}
                </span>
              </div>

              <div className="flex items-end gap-2">
                <span className="text-4xl font-bold text-slate-100 tabular-nums">
                  {result.targetLow}–{result.targetHigh}
                </span>
                <span className="text-sm text-slate-400 mb-1">mmHg</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-cyan-400">
                <TrendingDown className="w-4 h-4" />
                <span>خفض مطلوب ≈ {result.totalReductionPct}% من الضغط الأساسي ({baselineIOP} mmHg)</span>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-slate-300">موعد المتابعة</p>
                    <p className="text-xs text-slate-500">{result.octIntervalOverride ?? result.followUp}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-slate-300">درجة العلاج المقترحة</p>
                    <p className="text-xs text-slate-500">{result.therapyTier}</p>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 pt-2 border-t border-slate-800/60 leading-relaxed">
                {result.stageDef.note}
              </p>

              {loaded && (
                <ClinicalStatusBadge itemId="iop-engine" source={EVIDENCE_SOURCE} edited={isEdited} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
