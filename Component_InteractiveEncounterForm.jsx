import React, { useMemo, useState, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, Info, AlertTriangle, HelpCircle, Stethoscope,
  Eye, FlaskConical, Pill, ClipboardList, CheckCircle2, FileText, Copy, Save,
  X, ShieldAlert, Plus, Edit3,
} from 'lucide-react';
import {
  resolveNextNode, resolveHistoryNode, computeDifferentials, getTriggeredInvestigations,
  getSafetyCheck, buildClinicalReport, flattenReportToText, groupByLocalization, recognizePatterns,
  groupByFamily, pickNextBestQuestion, rankInvestigationsByYield, getConfirmationStatus, runQualityCheck,
} from './Core_EncounterEngine';
import { CLINICAL_PATTERNS, PATHWAY_QUESTIONS, DISEASE_FAMILIES } from './Data_InteractiveEncounters';
import { resolveBilingual } from './Core_Translations';
import { useLanguage } from './Core_LanguageContext';
import { saveEncounterReport } from './Core_Database';

const STAGES = ['history', 'redFlags', 'exam', 'patternRecognition', 'differentials', 'investigations', 'confirm', 'management', 'report'];

// ---------------------------------------------------------------------------
// SHARED PIECES
// ---------------------------------------------------------------------------

function StageProgress({ stage }) {
  const idx = STAGES.indexOf(stage);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1">
      {STAGES.map((s, i) => (
        <div key={s} className="flex items-center gap-1 shrink-0">
          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold
            ${i < idx ? 'bg-cyan-600 text-white' : i === idx ? 'bg-cyan-500/20 border border-cyan-500 text-cyan-300' : 'bg-slate-800 text-slate-600'}`}>
            {i < idx ? '✓' : i + 1}
          </div>
          {i < STAGES.length - 1 && <div className={`w-3 h-px ${i < idx ? 'bg-cyan-600' : 'bg-slate-800'}`} />}
        </div>
      ))}
    </div>
  );
}

function ChipSingle({ options, value, onChange, tt }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => (
        <button key={opt.value} onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition
            ${value === opt.value ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
          {tt(opt.label)}
        </button>
      ))}
    </div>
  );
}

function ChipMulti({ options, values = [], onChange, tt }) {
  const toggle = (v) => onChange(values.includes(v) ? values.filter(x => x !== v) : [...values, v]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => (
        <button key={opt.value} onClick={() => toggle(opt.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition
            ${values.includes(opt.value) ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
          {tt(opt.label)}
        </button>
      ))}
    </div>
  );
}

/** Single-select from real per-item clinical vocabulary (replaces the old generic tri-state). */
function ClinicalFindingSelect({ options, value, onChange, tt }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => (
        <button key={opt.value} onClick={() => onChange(opt.value)}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition
            ${value === opt.value
              ? (opt.value === 'notExamined' ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-rose-500/15 border-rose-500 text-rose-300')
              : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
          {tt(opt.label)}
        </button>
      ))}
    </div>
  );
}

/** Multi-select finding list with explicit "clear/negative" and "not examined" as real labeled options, not generic buttons. */
function MultiFinding({ options, negativeLabel, notExaminedLabel, values = [], onChange, tt }) {
  const NEG = 'negative', NOTEX = 'notExamined';
  const toggle = (v) => {
    if (v === NEG || v === NOTEX) { onChange([v]); return; }
    const withoutSpecial = values.filter(x => x !== NEG && x !== NOTEX);
    onChange(withoutSpecial.includes(v) ? withoutSpecial.filter(x => x !== v) : [...withoutSpecial, v]);
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => (
        <button key={opt.value} onClick={() => toggle(opt.value)}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition
            ${values.includes(opt.value) ? 'bg-rose-500/15 border-rose-500 text-rose-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
          {tt(opt.label)}
        </button>
      ))}
      <button onClick={() => toggle(NEG)}
        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition
          ${values.includes(NEG) ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
        {tt(negativeLabel)}
      </button>
      <button onClick={() => toggle(NOTEX)}
        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition
          ${values.includes(NOTEX) ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>
        {tt(notExaminedLabel)}
      </button>
    </div>
  );
}

function NumberInput({ value, onChange, tt }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : parseInt(e.target.value, 10))}
        placeholder={tt({ ar: 'العمر', en: 'Age' })}
        className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 text-center"
      />
      <span className="text-xs text-slate-500">{tt({ ar: 'سنة', en: 'years' })}</span>
    </div>
  );
}

function StaticInfoToggle({ text, tt }) {
  const [open, setOpen] = useState(false);
  if (!text || (!text.ar && !text.en)) return null;
  return (
    <>
      <button onClick={() => setOpen(!open)} className={`p-1 rounded-md shrink-0 ${open ? 'bg-slate-700 text-slate-200' : 'text-slate-600'}`}>
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && <p className="text-[10.5px] text-slate-500 bg-slate-950/60 border border-slate-800 rounded-lg p-2 mt-1 w-full basis-full">{tt(text)}</p>}
    </>
  );
}

// ---------------------------------------------------------------------------
// STAGE 1 — HISTORY (graph walk, with real Previous + age-gated dynamic nodes)
// ---------------------------------------------------------------------------

function HistoryStage({ pathway, nodeId, historyAnswers, onAnswer, onPrevious, canGoPrevious, tt }) {
  const rawNode = pathway.historyFlow.nodes[nodeId];
  if (!rawNode) return null;
  const node = resolveHistoryNode(rawNode, historyAnswers); // age-gated content resolved here

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={onPrevious} disabled={!canGoPrevious}
          className="flex items-center gap-1 text-[11px] text-slate-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-cyan-400">
          <ChevronLeft className="w-3.5 h-3.5" /> {tt({ ar: 'السابق', en: 'Previous' })}
        </button>
      </div>
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <p className="text-sm text-slate-100 font-medium flex-1">{tt(node.text)}</p>
        <StaticInfoToggle text={node.clinicalRationale} tt={tt} />
      </div>

      {node.type === 'number-input' && (
        <NumberInputWithConfirm onConfirm={(val) => onAnswer(node, val, String(val))} tt={tt} />
      )}
      {node.type === 'single-select' && (
        <ChipSingle options={node.options} value={undefined} onChange={(v) => onAnswer(node, v)} tt={tt} />
      )}
      {node.type === 'multi-select' && (
        <MultiSelectWithConfirm options={node.options} onConfirm={(vals, labels) => onAnswer(node, vals, labels)} tt={tt} />
      )}
    </div>
  );
}

function NumberInputWithConfirm({ onConfirm, tt }) {
  const [val, setVal] = useState('');
  return (
    <div className="flex items-center gap-2">
      <NumberInput value={val === '' ? null : val} onChange={(v) => setVal(v ?? '')} tt={tt} />
      <button disabled={val === '' || val == null} onClick={() => onConfirm(val)}
        className="bg-cyan-600 disabled:opacity-30 text-white text-xs font-semibold px-4 py-2 rounded-lg">
        {tt({ ar: 'متابعة', en: 'Continue' })}
      </button>
    </div>
  );
}

function MultiSelectWithConfirm({ options, onConfirm, tt }) {
  const [values, setValues] = useState([]);
  return (
    <div className="space-y-2">
      <ChipMulti options={options} values={values} onChange={setValues} tt={tt} />
      <button
        disabled={values.length === 0}
        onClick={() => onConfirm(values, values.map(v => tt(options.find(o => o.value === v)?.label)).join('، '))}
        className="w-full bg-cyan-600 disabled:opacity-30 text-white text-xs font-semibold py-2 rounded-lg"
      >
        {tt({ ar: 'متابعة', en: 'Continue' })}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 2 — RED FLAGS + SYMPTOM FLAGS
// ---------------------------------------------------------------------------

function RedFlagsStage({ pathway, redFlagValues, onToggleRedFlag, symptomValues, onToggleSymptom, tt }) {
  return (
    <div className="space-y-3">
      <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-4 space-y-3">
        <p className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" /> {tt({ ar: 'علامات الإنذار', en: 'Red Flags' })}
        </p>
        {pathway.redFlags.map(f => {
          const active = !!redFlagValues[f.id];
          return (
            <div key={f.id} className="space-y-1">
              <button onClick={() => onToggleRedFlag(f.id, !active)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-right transition
                  ${active ? 'bg-rose-500/15 border-rose-500/50' : 'bg-slate-900 border-slate-800'}`}>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${active ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                  {active ? tt({ ar: 'موجود', en: 'Present' }) : tt({ ar: 'غير موجود', en: 'Absent' })}
                </span>
                <span className={`text-xs flex-1 text-right ${active ? 'text-rose-200 font-medium' : 'text-slate-400'}`}>{tt(f.text)}</span>
              </button>
              {active && <p className="text-[10.5px] text-rose-400 px-1">⚠ {tt(f.urgentAction)}</p>}
            </div>
          );
        })}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-semibold text-slate-400">{tt({ ar: 'أعراض إضافية مهمة', en: 'Additional important symptoms' })}</p>
        <div className="flex flex-wrap gap-1.5">
          {pathway.symptomFlags.map(s => (
            <button key={s.id} onClick={() => onToggleSymptom(s.id, !symptomValues[s.id])}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition
                ${symptomValues[s.id] ? 'bg-amber-500/15 border-amber-500 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
              {tt(s.text)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 3 — EXAMINATION (real vocabulary + conditional sub-detail)
// ---------------------------------------------------------------------------

function ExamItemRow({ item, examValues, onChange, onSubDetailChange, tt }) {
  const value = examValues[item.id];
  const selectedOption = item.options?.find(o => o.value === value);

  return (
    <div className="space-y-1.5">
      <p className="text-xs text-slate-400">{tt(item.label)}</p>
      {item.type === 'clinical-finding' && (
        <ClinicalFindingSelect options={item.options} value={value} onChange={(v) => onChange(item.id, v)} tt={tt} />
      )}
      {item.type === 'multi-finding' && (
        <MultiFinding options={item.options} negativeLabel={item.negativeLabel} notExaminedLabel={item.notExaminedLabel}
          values={value || []} onChange={(v) => onChange(item.id, v)} tt={tt} />
      )}
      {item.type === 'numeric-input' && (
        <div className="flex items-center gap-2">
          <input type="number" value={value ?? ''} onChange={(e) => onChange(item.id, e.target.value === '' ? null : parseFloat(e.target.value))}
            className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 text-center" />
          {item.unit && <span className="text-xs text-slate-500">{tt(item.unit)}</span>}
        </div>
      )}
      {selectedOption?.subDetail && (
        <div className="pr-3 pt-1 space-y-1 border-r-2 border-violet-600/30">
          <p className="text-[10.5px] text-violet-300">{tt(selectedOption.subDetail.text)}</p>
          {selectedOption.subDetail.type === 'multi-select' ? (
            <ChipMulti options={selectedOption.subDetail.options} values={examValues[`${item.id}_detail`] || []}
              onChange={(v) => onSubDetailChange(`${item.id}_detail`, v)} tt={tt} />
          ) : (
            <ChipSingle options={selectedOption.subDetail.options} value={examValues[`${item.id}_detail`]}
              onChange={(v) => onSubDetailChange(`${item.id}_detail`, v)} tt={tt} />
          )}
        </div>
      )}
      {selectedOption?.followUps?.map(fu => (
        <div key={fu.id} className="pr-3 pt-1 space-y-1 border-r-2 border-amber-600/30">
          <p className="text-[10.5px] text-amber-300">{tt(fu.text)}</p>
          {fu.type === 'multi-select' ? (
            <ChipMulti options={fu.options} values={examValues[fu.id] || []} onChange={(v) => onSubDetailChange(fu.id, v)} tt={tt} />
          ) : (
            <ChipSingle options={fu.options} value={examValues[fu.id]} onChange={(v) => onSubDetailChange(fu.id, v)} tt={tt} />
          )}
        </div>
      ))}
    </div>
  );
}

function ExamStage({ pathway, examValues, onChange, tt }) {
  return (
    <div className="space-y-3">
      {pathway.examSections.map(section => (
        <div key={section.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5" /> {tt(section.title)}
          </p>
          {section.items.map(item => (
            <ExamItemRow key={item.id} item={item} examValues={examValues} onChange={onChange} onSubDetailChange={onChange} tt={tt} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 3.5 — PATTERN RECOGNITION (the new intermediate layer)
// ---------------------------------------------------------------------------

function PatternRecognitionStage({ recognizedPatterns, patternAnswers, onAnswer, tt }) {
  if (recognizedPatterns.length === 0) {
    return (
      <p className="text-center text-xs text-slate-500 bg-slate-900 border border-slate-800 rounded-2xl py-6">
        {tt({ ar: 'لا يوجد نمط سريري مميّز مطابق حسب البيانات الحالية — تابعي مباشرة للتشخيصات', en: 'No distinct clinical pattern matched by current data — proceed directly to differentials' })}
      </p>
    );
  }

  const allPathwayIds = [...new Set(recognizedPatterns.flatMap(p => p.triggeredPathways))];

  return (
    <div className="space-y-3">
      {recognizedPatterns.map(p => (
        <div key={p.id} className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl p-4">
          <p className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wide mb-1">{tt({ ar: 'النمط السريري المُتعرَّف عليه', en: 'Recognized clinical pattern' })}</p>
          <p className="text-sm text-cyan-200 font-medium">{tt(p.label)}</p>
        </div>
      ))}

      {allPathwayIds.length === 0 && (
        <p className="text-center text-xs text-slate-500 bg-slate-900 border border-slate-800 rounded-2xl py-4">
          {tt({ ar: 'هذا النمط لا يفتح أسئلة إضافية متعمّقة بعد — تابعي للتشخيصات', en: 'This pattern doesn\u2019t yet open deeper targeted questions — proceed to differentials' })}
        </p>
      )}

      {allPathwayIds.map(pathwayId => {
        const pathway = PATHWAY_QUESTIONS[pathwayId];
        if (!pathway) return null;
        return (
          <div key={pathwayId} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-violet-300">{tt(pathway.label)}</p>
            {pathway.questions.map(q => (
              <div key={q.id} className="space-y-1.5">
                <p className="text-xs text-slate-300">{tt(q.text)}</p>
                {q.type === 'single-select' ? (
                  <ChipSingle options={q.options} value={patternAnswers[q.id]} onChange={(v) => onAnswer(q.id, v)} tt={tt} />
                ) : (
                  <ChipMulti options={q.options} values={patternAnswers[q.id] || []} onChange={(v) => onAnswer(q.id, v)} tt={tt} />
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 4 — DIFFERENTIALS
// ---------------------------------------------------------------------------

const CATEGORY_STYLE = {
  common: { bg: 'bg-slate-800', text: 'text-slate-300', label: { ar: 'شائع', en: 'Common' } },
  'sight-threatening': { bg: 'bg-rose-500/15', text: 'text-rose-300', label: { ar: 'مهدد للبصر', en: 'Sight-threatening' } },
  'rare-important': { bg: 'bg-violet-500/15', text: 'text-violet-300', label: { ar: 'نادر ومهم', en: 'Rare but important' } },
};

const URGENCY_STYLE = {
  emergency: { bg: 'bg-rose-500 text-white', label: { ar: 'طوارئ', en: 'Emergency' } },
  urgent: { bg: 'bg-amber-500 text-amber-950', label: { ar: 'عاجل', en: 'Urgent' } },
  routine: { bg: 'bg-slate-700 text-slate-300', label: { ar: 'روتيني', en: 'Routine' } },
};

const ANATOMICAL_LABELS = {
  refractive: { ar: 'انكسارية', en: 'Refractive' },
  'ocular-surface': { ar: 'سطح العين', en: 'Ocular Surface' },
  lens: { ar: 'العدسة', en: 'Lens' },
  vitreous: { ar: 'الجسم الزجاجي', en: 'Vitreous' },
  'retina-vascular': { ar: 'شبكية وعائية', en: 'Retina — Vascular' },
  'retina-degenerative': { ar: 'شبكية تنكسية/وراثية', en: 'Retina — Degenerative' },
  macula: { ar: 'البقعة', en: 'Macula' },
  'optic-nerve': { ar: 'العصب البصري', en: 'Optic Nerve' },
  glaucoma: { ar: 'الجلوكوما', en: 'Glaucoma' },
  'neuro-ophthalmology': { ar: 'طب أعصاب العيون', en: 'Neuro-Ophthalmology' },
};

const STATE_STYLE = {
  highlyCompatible: { bg: 'bg-emerald-500', text: 'text-emerald-950', label: { ar: 'متوافق جداً', en: 'Highly compatible' } },
  possible: { bg: 'bg-amber-500/80', text: 'text-amber-950', label: { ar: 'محتمل', en: 'Possible' } },
};

function DiagnosisCard({ d, isOpen, onToggle, tt }) {
  const urg = URGENCY_STYLE[d.urgency] ?? URGENCY_STYLE.routine;
  const cat = CATEGORY_STYLE[d.category];
  const state = STATE_STYLE[d.state] ?? STATE_STYLE.possible;
  return (
    <div className={`rounded-2xl border overflow-hidden ${d.state === 'highlyCompatible' ? 'border-emerald-500/40' : 'border-slate-800'} bg-slate-900`}>
      <button onClick={onToggle} className="w-full flex items-center gap-2 p-3.5 text-right flex-wrap">
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${state.bg} ${state.text} shrink-0`}>{tt(state.label)}</span>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${urg.bg} shrink-0`}>{tt(urg.label)}</span>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${cat.bg} ${cat.text} shrink-0`}>{tt(cat.label)}</span>
        <span className="text-xs font-medium text-slate-200 flex-1">{tt(d.label)}</span>
      </button>
      {isOpen && (
        <div className="px-3.5 pb-3.5 space-y-2.5 border-t border-slate-800 pt-3">
          {d.supportingMatched.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-emerald-400 mb-1">{tt({ ar: 'مع التشخيص', en: 'Supporting' })}</p>
              {d.supportingMatched.map((s, i) => <p key={i} className="text-[10.5px] text-slate-400">+ {tt(s.explain)}</p>)}
            </div>
          )}
          {d.againstMatched.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-rose-400 mb-1">{tt({ ar: 'ضد التشخيص', en: 'Against' })}</p>
              {d.againstMatched.map((s, i) => <p key={i} className="text-[10.5px] text-slate-400">− {tt(s.explain)}</p>)}
            </div>
          )}
          {d.missingInfo.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-amber-400 mb-1">{tt({ ar: 'ناقص — يمنع الوصول لـ"متوافق جداً"', en: 'Missing — blocks reaching "Highly compatible"' })}</p>
              {d.missingInfo.map((s, i) => <p key={i} className="text-[10.5px] text-slate-400">? {tt(s.explain)}</p>)}
            </div>
          )}
          {d.dangerousAlternatives.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-violet-400 mb-1">{tt({ ar: 'يجب عدم تفويته', en: 'Must not be missed' })}</p>
              <p className="text-[10.5px] text-slate-400">{d.dangerousAlternatives.join('، ')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DifferentialsStage({ ranked, tt, customDiagnoses, onAddCustom, pathwayKey, nextBestQuestion }) {
  const [expandedId, setExpandedId] = useState(ranked.find(d => d.state !== 'excluded')?.id ?? null);
  const [showExcluded, setShowExcluded] = useState(false);
  const [customText, setCustomText] = useState('');

  const active = useMemo(() => ranked.filter(d => d.state !== 'excluded'), [ranked]);
  const excluded = useMemo(() => ranked.filter(d => d.state === 'excluded'), [ranked]);
  const localizationGroups = useMemo(() => groupByLocalization(ranked), [ranked]);
  const topLocalization = localizationGroups[0];

  const families = DISEASE_FAMILIES[pathwayKey];
  const familyGroups = useMemo(() => families ? groupByFamily(ranked, families) : [], [ranked, families]);

  return (
    <div className="space-y-3">
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
        <p className="text-[10.5px] text-amber-300 leading-relaxed">
          {tt({ ar: 'الترتيب مساعد فقط — بإمكانك دائماً اعتماد أي تشخيص، تجاهل الترتيب، أو إضافة تشخيص غير مذكور بالخطوة القادمة.', en: 'This ranking is advisory only — you can always confirm any diagnosis, ignore the ranking, or add one not listed, in the next step.' })}
        </p>
      </div>

      {topLocalization && (
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3">
          <p className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wide mb-1">{tt({ ar: 'التوضّع التشريحي الأرجح', en: 'Most likely anatomical localization' })}</p>
          <p className="text-sm text-cyan-200 font-medium">{tt(ANATOMICAL_LABELS[topLocalization.category] ?? { ar: topLocalization.category, en: topLocalization.category })}</p>
        </div>
      )}

      {nextBestQuestion && (
        <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-3">
          <p className="text-[10px] text-violet-400 font-semibold uppercase tracking-wide mb-1">{tt({ ar: 'أفضل سؤال تالٍ (يميّز أكثر التشخيصات)', en: 'Best next question (discriminates the most diagnoses)' })}</p>
          <p className="text-sm text-violet-200 font-medium">{tt(nextBestQuestion.text)}</p>
          <p className="text-[10px] text-violet-400/70 mt-1">{tt({ ar: `يؤثر على ${nextBestQuestion.discriminatingCount} تشخيص نشِط — راجعي مرحلة "النمط السريري" للإجابة عليه`, en: `Affects ${nextBestQuestion.discriminatingCount} active diagnoses — answer it back in the "Clinical Pattern" stage` })}</p>
        </div>
      )}

      {familyGroups.length > 0 ? (
        familyGroups.map(g => (
          <div key={g.familyId} className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <p className="text-[11px] font-bold text-violet-300">{tt(g.label)}</p>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${STATE_STYLE[g.state].bg} ${STATE_STYLE[g.state].text}`}>{tt(STATE_STYLE[g.state].label)}</span>
              <span className="text-[10px] text-slate-600">({g.members.length})</span>
            </div>
            {g.members.map(d => (
              <DiagnosisCard key={d.id} d={d} isOpen={expandedId === d.id} onToggle={() => setExpandedId(expandedId === d.id ? null : d.id)} tt={tt} />
            ))}
          </div>
        ))
      ) : (
        active.map(d => (
          <DiagnosisCard key={d.id} d={d} isOpen={expandedId === d.id} onToggle={() => setExpandedId(expandedId === d.id ? null : d.id)} tt={tt} />
        ))
      )}

      {customDiagnoses.map((c, i) => (
        <div key={`custom-${i}`} className="rounded-2xl border border-violet-500/40 bg-violet-500/5 p-3.5">
          <p className="text-[9px] font-bold text-violet-400 mb-1">{tt({ ar: 'مضاف يدوياً', en: 'Manually added' })}</p>
          <p className="text-xs text-slate-200">{c}</p>
        </div>
      ))}

      {excluded.length > 0 && (
        <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl">
          <button onClick={() => setShowExcluded(!showExcluded)} className="w-full flex items-center justify-between p-3 text-right">
            <span className="text-[10.5px] text-slate-500">{tt({ ar: 'تشخيصات مُستبعَدة', en: 'Excluded diagnoses' })} ({excluded.length})</span>
            <ChevronRight className={`w-3.5 h-3.5 text-slate-600 transition-transform ${showExcluded ? '-rotate-90' : ''}`} />
          </button>
          {showExcluded && (
            <div className="px-3 pb-3 space-y-1.5">
              {excluded.map(d => (
                <p key={d.id} className="text-[10.5px] text-slate-500">
                  <span className="text-slate-400">{tt(d.label)}</span> — {tt(d.excludedReason)}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="bg-slate-900 border border-dashed border-slate-700 rounded-2xl p-3.5 space-y-2">
        <p className="text-[11px] text-slate-400 flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> {tt({ ar: 'إضافة تشخيص غير مذكور', en: 'Add a diagnosis not listed' })}</p>
        <div className="flex gap-2">
          <input value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder={tt({ ar: 'اكتبي التشخيص...', en: 'Type diagnosis...' })}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200" />
          <button onClick={() => { if (customText.trim()) { onAddCustom(customText.trim()); setCustomText(''); } }}
            className="bg-slate-800 text-slate-300 text-xs px-3 rounded-lg">{tt({ ar: 'إضافة', en: 'Add' })}</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 5 — INVESTIGATIONS (tiered)
// ---------------------------------------------------------------------------

const YIELD_META = {
  high: { label: { ar: 'عائد تشخيصي عالي', en: 'High diagnostic yield' }, color: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  medium: { label: { ar: 'عائد متوسط', en: 'Medium yield' }, color: 'text-amber-300', bg: 'bg-amber-500/10 border-amber-500/30' },
  low: { label: { ar: 'عائد منخفض حالياً', en: 'Low yield currently' }, color: 'text-slate-400', bg: 'bg-slate-800/40 border-slate-700' },
};

function InvestigationsStage({ triggered, checked, onToggle, tt }) {
  if (triggered.length === 0) {
    return <p className="text-center text-xs text-slate-500 bg-slate-900 border border-slate-800 rounded-2xl py-6">{tt({ ar: 'لا فحوصات إضافية مُقترَحة حسب البيانات الحالية', en: 'No additional investigations suggested by current data' })}</p>;
  }
  return (
    <div className="space-y-3">
      <p className="text-[10.5px] text-slate-500 px-1">{tt({ ar: 'مرتّبة حسب العائد التشخيصي — كم من التشخيصات النشِطة العليا يميّز هذا الفحص، وليس فقط "له علاقة"', en: 'Sorted by diagnostic yield — how many of the current top active diagnoses this actually separates, not just "relevant"' })}</p>
      {triggered.map(inv => {
        const isChecked = !!checked[inv.id];
        const yieldMeta = YIELD_META[inv.yieldTier] ?? YIELD_META.low;
        return (
          <div key={inv.id} className={`rounded-2xl border p-3.5 space-y-1.5 ${yieldMeta.bg}`}>
            <button onClick={() => onToggle(inv.id, !isChecked)} className="w-full flex items-center gap-2.5 text-right">
              <div className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center ${isChecked ? 'bg-cyan-500 border-cyan-500' : 'border-slate-700'}`}>
                {isChecked && <CheckCircle2 className="w-3 h-3 text-slate-950" />}
              </div>
              <span className={`text-xs font-medium flex-1 ${isChecked ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{tt(inv.text)}</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${yieldMeta.color}`}>{tt(yieldMeta.label)}</span>
            </button>
            {inv.purpose && <p className="text-[10.5px] text-slate-400 pr-6">{tt({ ar: 'الهدف: ', en: 'Purpose: ' })}{tt(inv.purpose)}</p>}
            <p className="text-[10px] text-slate-500 pr-6">{tt({ ar: 'السبب: ', en: 'Why: ' })}{tt(inv.triggeredBy)}</p>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 6 — CONFIRMATION (mandatory safety layer)
// ---------------------------------------------------------------------------

function ConfirmStage({ ranked, customDiagnoses, confirmedId, customDiagnosisText, onSelect, onSelectCustom, getSafety, confirmationStatus, tt }) {
  const safety = confirmedId ? getSafety(confirmedId) : null;
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400 px-1">{tt({ ar: 'اختاري التشخيص للتأكيد (بإمكانك اختيار أي واحد، مو بالضرورة الأعلى ترتيباً):', en: 'Select the diagnosis to confirm (any one, not necessarily top-ranked):' })}</p>
      <div className="flex flex-wrap gap-2">
        {ranked.filter(d => d.state !== 'excluded').map(d => (
          <button key={d.id} onClick={() => onSelect(d.id)}
            className={`px-3 py-2 rounded-lg text-xs font-medium border transition
              ${confirmedId === d.id ? 'bg-cyan-600 border-cyan-600 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
            {tt(d.label)}
          </button>
        ))}
        {customDiagnoses.map((c, i) => (
          <button key={i} onClick={() => onSelectCustom(c)}
            className={`px-3 py-2 rounded-lg text-xs font-medium border transition
              ${customDiagnosisText === c ? 'bg-violet-600 border-violet-600 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
            {c}
          </button>
        ))}
      </div>

      {(confirmedId || customDiagnosisText) && (
        <div className={`rounded-xl border p-3 text-center ${confirmationStatus === 'confirmed' ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-amber-500/10 border-amber-500/40'}`}>
          <p className={`text-sm font-bold ${confirmationStatus === 'confirmed' ? 'text-emerald-300' : 'text-amber-300'}`}>
            {confirmationStatus === 'confirmed' ? tt({ ar: '✓ مؤكَّد', en: '✓ Confirmed' }) : tt({ ar: '~ محتمل — لسا مو مؤكَّد', en: '~ Probable — not yet Confirmed' })}
          </p>
          {confirmationStatus !== 'confirmed' && (
            <p className="text-[10.5px] text-amber-400/80 mt-1">{tt({ ar: 'يحتاج فحص/استقصاء ناقص، أو تشخيص خطير لسا ما استُبعد — راجعي التفاصيل تحت', en: 'Needs a missing exam/investigation, or an unexcluded dangerous alternative — see details below' })}</p>
          )}
        </div>
      )}

      {safety && (
        <div className={`rounded-2xl border p-4 space-y-3 ${safety.isClear ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-amber-500/5 border-amber-500/40'}`}>
          <p className={`text-xs font-semibold flex items-center gap-1.5 ${safety.isClear ? 'text-emerald-400' : 'text-amber-400'}`}>
            <ShieldAlert className="w-4 h-4" /> {tt({ ar: 'طبقة الأمان قبل التأكيد', en: 'Safety Layer Before Confirming' })}
          </p>
          {safety.isClear && <p className="text-xs text-emerald-300">{tt({ ar: 'لا توجد اعتراضات — جاهز للتأكيد', en: 'No objections — ready to confirm' })}</p>}
          {safety.dangerousAlternatives.length > 0 && (
            <div><p className="text-[10.5px] font-semibold text-rose-400 mb-1">{tt({ ar: 'تشخيصات خطيرة يجب استبعادها أولاً:', en: 'Dangerous alternatives to exclude first:' })}</p>
              {safety.dangerousAlternatives.map((l, i) => <p key={i} className="text-[10.5px] text-slate-300">— {tt(l)}</p>)}</div>
          )}
          {safety.missingExam.length > 0 && (
            <div><p className="text-[10.5px] font-semibold text-amber-400 mb-1">{tt({ ar: 'فحوصات مطلوبة غير مكتملة:', en: 'Required exam not yet done:' })}</p>
              {safety.missingExam.map((l, i) => <p key={i} className="text-[10.5px] text-slate-300">— {tt(l)}</p>)}</div>
          )}
          {safety.missingInvestigations.length > 0 && (
            <div><p className="text-[10.5px] font-semibold text-amber-400 mb-1">{tt({ ar: 'فحوصات مساعدة ناقصة:', en: 'Missing investigations:' })}</p>
              {safety.missingInvestigations.map((l, i) => <p key={i} className="text-[10.5px] text-slate-300">— {tt(l)}</p>)}</div>
          )}
          {safety.activeRedFlags.length > 0 && (
            <div><p className="text-[10.5px] font-semibold text-rose-400 mb-1">{tt({ ar: 'علامات إنذار نشطة تتطلب إجراءً:', en: 'Active red flags requiring action:' })}</p>
              {safety.activeRedFlags.map((f, i) => <p key={i} className="text-[10.5px] text-slate-300">⚠ {tt(f.text)} — {tt(f.urgentAction)}</p>)}</div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 7 — MANAGEMENT
// ---------------------------------------------------------------------------

function ManagementStage({ mgmt, treatmentText, setTreatmentText, counselingText, setCounselingText, tt }) {
  const [editing, setEditing] = useState(false);
  const [draftTreatment, setDraftTreatment] = useState('');
  const [draftCounseling, setDraftCounseling] = useState('');

  if (!mgmt) return <p className="text-center text-xs text-slate-500 py-6">{tt({ ar: 'أكّدي تشخيصاً أولاً', en: 'Confirm a diagnosis first' })}</p>;

  const startEditing = () => {
    setDraftTreatment(treatmentText.join('\n'));
    setDraftCounseling(counselingText.join('\n'));
    setEditing(true);
  };
  const saveEditing = () => {
    setTreatmentText(draftTreatment.split('\n').map(l => l.trim()).filter(Boolean));
    setCounselingText(draftCounseling.split('\n').map(l => l.trim()).filter(Boolean));
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="space-y-3">
        <div className="bg-slate-900 border border-violet-600/40 rounded-2xl p-4 space-y-3">
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">{tt({ ar: 'خطة العلاج (سطر لكل نقطة)', en: 'Treatment plan (one line per point)' })}</label>
            <textarea value={draftTreatment} onChange={(e) => setDraftTreatment(e.target.value)} rows={6}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">{tt({ ar: 'توصيات المريض (سطر لكل نقطة)', en: 'Patient counseling (one line per point)' })}</label>
            <textarea value={draftCounseling} onChange={(e) => setDraftCounseling(e.target.value)} rows={4}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
          </div>
          <div className="flex gap-2">
            <button onClick={saveEditing} className="flex-1 bg-cyan-600 text-white text-xs font-semibold py-2.5 rounded-lg">{tt({ ar: 'حفظ التعديل', en: 'Save changes' })}</button>
            <button onClick={() => setEditing(false)} className="flex-1 bg-slate-800 text-slate-300 text-xs font-medium py-2.5 rounded-lg">{tt({ ar: 'إلغاء', en: 'Cancel' })}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
        <p className="text-[11px] font-semibold text-rose-300">{tt({ ar: 'A) إجراء فوري', en: 'A) Immediate Action' })}</p>
        {mgmt.immediateAction.map((x, i) => <p key={i} className="text-xs text-slate-300">— {tt(x)}</p>)}
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
        <p className="text-[11px] font-semibold text-cyan-300">{tt({ ar: 'B) العلاج النهائي', en: 'B) Definitive Treatment' })}</p>
        {mgmt.definitiveTreatment.map((x, i) => <p key={i} className="text-xs text-slate-300">— {tt(x)}</p>)}
      </div>
      {mgmt.prescription.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <p className="text-[11px] font-semibold text-emerald-300">{tt({ ar: 'C) الوصفة', en: 'C) Prescription' })}</p>
          {mgmt.prescription.map((p, i) => (
            <p key={i} className="text-xs text-slate-300">{p.medication} — {tt(p.frequency)} — {tt(p.duration)}</p>
          ))}
        </div>
      )}
      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-4 space-y-2">
        <p className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5"><ClipboardList className="w-3.5 h-3.5" /> {tt({ ar: 'D) توصيات المريض', en: 'D) Patient Counseling' })}</p>
        {mgmt.counseling.map((x, i) => <p key={i} className="text-xs text-slate-200">✓ {tt(x)}</p>)}
      </div>
      <button onClick={startEditing} className="w-full flex items-center justify-center gap-1.5 bg-violet-600/20 border border-violet-600/40 text-violet-300 text-xs font-medium py-2.5 rounded-xl">
        <Edit3 className="w-3.5 h-3.5" /> {tt({ ar: 'تعديل خطة العلاج والتوصيات', en: 'Edit treatment plan & counseling' })}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// STAGE 8 — REPORT
// ---------------------------------------------------------------------------

function ReportStage({ sections, onSave, saveState, qualityCheck, tt }) {
  const [editedSections, setEditedSections] = useState(sections);
  const reportText = flattenReportToText(editedSections, new Date().toLocaleDateString('ar-SA'));

  const updateLine = (sIdx, lIdx, value) => {
    setEditedSections(prev => prev.map((s, i) => i !== sIdx ? s : { ...s, lines: s.lines.map((l, j) => j === lIdx ? value : l) }));
  };

  return (
    <div className="space-y-3">
      {qualityCheck && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">{tt({ ar: 'فحص جودة داخلي', en: 'Internal quality self-check' })}</p>
          {qualityCheck.map(c => (
            <p key={c.key} className={`text-[11px] flex items-center gap-1.5 ${c.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
              {c.passed ? '✓' : '○'} {tt(c.label)}
            </p>
          ))}
        </div>
      )}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        {editedSections.map((s, sIdx) => (
          <div key={sIdx} className="space-y-1.5">
            <p className="text-[11px] font-bold text-cyan-400">{s.heading}</p>
            {s.lines.map((l, lIdx) => (
              <input key={lIdx} value={l} onChange={(e) => updateLine(sIdx, lIdx, e.target.value)}
                className="w-full bg-slate-950 border border-slate-800/60 rounded px-2 py-1 text-[11px] text-slate-300" />
            ))}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={() => navigator.clipboard?.writeText(reportText).catch(() => {})}
          className="flex-1 flex items-center justify-center gap-1.5 bg-slate-800 text-slate-200 text-xs font-medium py-3 rounded-xl">
          <Copy className="w-3.5 h-3.5" /> {tt({ ar: 'نسخ', en: 'Copy' })}
        </button>
        <button onClick={() => onSave(reportText)}
          className="flex-1 flex items-center justify-center gap-1.5 bg-cyan-600 text-white text-xs font-semibold py-3 rounded-xl">
          <Save className="w-3.5 h-3.5" /> {saveState === 'saved' ? tt({ ar: 'تم الحفظ ✓', en: 'Saved ✓' }) : tt({ ar: 'حفظ بالسجل', en: 'Save to record' })}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------

export default function InteractiveEncounterForm({ pathway, libraryEntry, onBack }) {
  const { lang } = useLanguage();
  const tt = useCallback((pair) => resolveBilingual(pair, lang), [lang]);

  const [stage, setStage] = useState('history');
  const [historyNodeId, setHistoryNodeId] = useState(pathway.historyFlow.startNodeId);
  const [historyTrail, setHistoryTrail] = useState([]); // [{nodeId, tag, value, selectedLabel}]
  const [historyAnswers, setHistoryAnswers] = useState({});
  const [redFlagValues, setRedFlagValues] = useState({});
  const [symptomValues, setSymptomValues] = useState({});
  const [examValues, setExamValues] = useState({});
  const [patternAnswers, setPatternAnswers] = useState({});
  const [investigationsChecked, setInvestigationsChecked] = useState({});
  const [customDiagnoses, setCustomDiagnoses] = useState([]);
  const [confirmedId, setConfirmedId] = useState(null);
  const [customDiagnosisText, setCustomDiagnosisText] = useState(null);
  const [treatmentText, setTreatmentText] = useState(null);
  const [counselingText, setCounselingText] = useState(null);
  const [saveState, setSaveState] = useState('idle');

  const recognizedPatterns = useMemo(
    () => recognizePatterns(
      { history: historyAnswers, redFlags: redFlagValues, symptomFlags: symptomValues, exam: examValues, pattern: patternAnswers, investigationsChecked },
      CLINICAL_PATTERNS
    ),
    [historyAnswers, redFlagValues, symptomValues, examValues, patternAnswers, investigationsChecked]
  );
  const recognizedPatternIds = useMemo(() => recognizedPatterns.map(p => p.id), [recognizedPatterns]);

  const ranked = useMemo(
    () => computeDifferentials(
      { history: historyAnswers, redFlags: redFlagValues, symptomFlags: symptomValues, exam: examValues, pattern: patternAnswers, investigationsChecked },
      pathway.differentials, recognizedPatternIds
    ),
    [historyAnswers, redFlagValues, symptomValues, examValues, patternAnswers, investigationsChecked, pathway.differentials, recognizedPatternIds]
  );

  const triggeredInvestigations = useMemo(
    () => getTriggeredInvestigations(
      { history: historyAnswers, redFlags: redFlagValues, symptomFlags: symptomValues, exam: examValues, pattern: patternAnswers, investigationsChecked },
      pathway.investigationRules
    ),
    [historyAnswers, examValues, redFlagValues, symptomValues, patternAnswers, investigationsChecked, pathway.investigationRules]
  );

  const activeResults = useMemo(() => ranked.filter(d => d.state !== 'excluded'), [ranked]);

  const rankedInvestigations = useMemo(
    () => rankInvestigationsByYield(triggeredInvestigations, activeResults, pathway.differentials),
    [triggeredInvestigations, activeResults, pathway.differentials]
  );

  const allPathwayQuestions = useMemo(() => Object.values(PATHWAY_QUESTIONS).flatMap(p => p.questions), []);
  const nextBestQuestion = useMemo(
    () => pickNextBestQuestion(activeResults, pathway.differentials, allPathwayQuestions,
      { history: historyAnswers, exam: examValues, pattern: patternAnswers, redFlags: redFlagValues, symptomFlags: symptomValues }),
    [activeResults, pathway.differentials, allPathwayQuestions, historyAnswers, examValues, patternAnswers, redFlagValues, symptomValues]
  );

  const getSafety = (diagId) => getSafetyCheck(diagId,
    { history: historyAnswers, redFlags: redFlagValues, symptomFlags: symptomValues, exam: examValues, pattern: patternAnswers, investigationsChecked },
    { differentials: pathway.differentials, examSections: pathway.examSections, investigationRules: pathway.investigationRules, redFlagDefs: pathway.redFlags, rankedResults: ranked });

  const confirmedResult = confirmedId ? ranked.find(d => d.id === confirmedId) : null;
  const confirmedSafety = confirmedId ? getSafety(confirmedId) : null;
  const confirmationStatus = useMemo(() => confirmedId ? getConfirmationStatus(confirmedResult, confirmedSafety) : 'probable',
    [confirmedId, confirmedResult, confirmedSafety]);

  const stageIdx = STAGES.indexOf(stage);
  const nextStage = () => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1]);
  const prevStage = () => stageIdx > 0 ? setStage(STAGES[stageIdx - 1]) : onBack();

  // --- history handlers ---
  const handleHistoryAnswer = (node, value, selectedLabelOverride) => {
    const resolved = resolveHistoryNode(node, historyAnswers);
    const selectedLabel = selectedLabelOverride ?? tt(resolved.options?.find(o => o.value === value)?.label ?? {});
    const updatedAnswers = { ...historyAnswers, [node.tag]: value };
    setHistoryAnswers(updatedAnswers);
    setHistoryTrail(prev => [...prev, { nodeId: node.id, tag: node.tag, value, selectedLabel }]);
    const next = resolveNextNode(node, Array.isArray(value) ? undefined : value, updatedAnswers);
    if (next == null) { setHistoryNodeId(null); nextStage(); }
    else setHistoryNodeId(next);
  };

  // Real "Previous": steps back exactly one history node, keeps all earlier answers.
  const handlePrevious = () => {
    if (historyTrail.length === 0) { onBack(); return; }
    const last = historyTrail[historyTrail.length - 1];
    setHistoryTrail(prev => prev.slice(0, -1));
    setHistoryAnswers(prev => { const next = { ...prev }; delete next[last.tag]; return next; });
    setHistoryNodeId(last.nodeId);
  };

  const mgmt = confirmedId ? pathway.managementTemplates[confirmedId] : null;
  const currentTreatmentLines = useMemo(() => treatmentText ?? [
    ...(mgmt?.immediateAction ?? []).map(tt), ...(mgmt?.definitiveTreatment ?? []).map(tt),
  ], [treatmentText, mgmt, tt]);
  const currentCounselingLines = useMemo(() => counselingText ?? (mgmt?.counseling ?? []).map(tt),
    [counselingText, mgmt, tt]);

  const reportSections = useMemo(() => {
    if (stage !== 'report') return [];
    return buildClinicalReport({
      lang, resolveBilingual, complaintTitle: libraryEntry.title,
      pathway,
      answers: { history: historyAnswers, redFlags: redFlagValues, symptomFlags: symptomValues, exam: examValues, pattern: patternAnswers, investigationsChecked },
      historyTrail: historyTrail.map(h => ({ node: resolveHistoryNode(pathway.historyFlow.nodes[h.nodeId], historyAnswers), selectedLabel: h.selectedLabel })),
      rankedDifferentials: ranked, confirmedId, customDiagnosisText, confirmationStatus,
      investigationsChecked, treatmentOverride: currentTreatmentLines, counselingOverride: currentCounselingLines,
    });
  }, [stage, lang, libraryEntry.title, pathway, historyTrail, ranked, confirmedId, customDiagnosisText, confirmationStatus,
      investigationsChecked, currentTreatmentLines, currentCounselingLines, historyAnswers, redFlagValues, symptomValues, examValues, patternAnswers]);

  const handleSaveReport = async (reportText) => {
    setSaveState('saving');
    try {
      await saveEncounterReport({ complaintTitle: libraryEntry.title, confirmedDiagnosis: customDiagnosisText || ranked.find(d => d.id === confirmedId)?.label?.ar, reportText });
      setSaveState('saved');
    } catch { setSaveState('idle'); }
  };

  const stageLabels = {
    history: { ar: 'التاريخ', en: 'History' }, redFlags: { ar: 'الإنذار', en: 'Red Flags' },
    exam: { ar: 'الفحص', en: 'Exam' }, patternRecognition: { ar: 'النمط السريري', en: 'Clinical Pattern' },
    differentials: { ar: 'التشخيصات', en: 'Differentials' },
    investigations: { ar: 'الفحوصات', en: 'Investigations' }, confirm: { ar: 'التأكيد', en: 'Confirm' },
    management: { ar: 'العلاج', en: 'Management' }, report: { ar: 'التقرير', en: 'Report' },
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between">
        <button onClick={stage === 'history' ? handlePrevious : prevStage} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-3.5 h-3.5" /> {tt({ ar: 'رجوع', en: 'Back' })}
        </button>
        <p className="text-[11px] font-semibold text-slate-300">{tt(stageLabels[stage])}</p>
      </div>
      <StageProgress stage={stage} />

      {stage === 'history' && (
        <HistoryStage pathway={pathway} nodeId={historyNodeId} historyAnswers={historyAnswers}
          onAnswer={handleHistoryAnswer} onPrevious={handlePrevious} canGoPrevious={historyTrail.length > 0} tt={tt} />
      )}
      {stage === 'redFlags' && (
        <RedFlagsStage pathway={pathway} redFlagValues={redFlagValues} onToggleRedFlag={(id, v) => setRedFlagValues(p => ({ ...p, [id]: v }))}
          symptomValues={symptomValues} onToggleSymptom={(id, v) => setSymptomValues(p => ({ ...p, [id]: v }))} tt={tt} />
      )}
      {stage === 'exam' && (
        <ExamStage pathway={pathway} examValues={examValues} onChange={(id, v) => setExamValues(p => ({ ...p, [id]: v }))} tt={tt} />
      )}
      {stage === 'patternRecognition' && (
        <PatternRecognitionStage recognizedPatterns={recognizedPatterns} patternAnswers={patternAnswers}
          onAnswer={(id, v) => setPatternAnswers(p => ({ ...p, [id]: v }))} tt={tt} />
      )}
      {stage === 'differentials' && (
        <DifferentialsStage ranked={ranked} tt={tt} customDiagnoses={customDiagnoses} onAddCustom={(txt) => setCustomDiagnoses(p => [...p, txt])}
          pathwayKey={pathway.key} nextBestQuestion={nextBestQuestion} />
      )}
      {stage === 'investigations' && (
        <InvestigationsStage triggered={rankedInvestigations} checked={investigationsChecked}
          onToggle={(id, v) => setInvestigationsChecked(p => ({ ...p, [id]: v }))} tt={tt} />
      )}
      {stage === 'confirm' && (
        <ConfirmStage ranked={ranked} customDiagnoses={customDiagnoses} confirmedId={confirmedId} customDiagnosisText={customDiagnosisText}
          onSelect={(id) => { setConfirmedId(id); setCustomDiagnosisText(null); }}
          onSelectCustom={(txt) => { setCustomDiagnosisText(txt); setConfirmedId(null); }}
          getSafety={getSafety} confirmationStatus={confirmationStatus} tt={tt} />
      )}
      {stage === 'management' && (
        <ManagementStage mgmt={mgmt} treatmentText={currentTreatmentLines} setTreatmentText={setTreatmentText}
          counselingText={currentCounselingLines} setCounselingText={setCounselingText} tt={tt} />
      )}
      {stage === 'report' && (
        <ReportStage sections={reportSections} onSave={handleSaveReport} saveState={saveState}
          qualityCheck={stage === 'report' ? runQualityCheck({
            recognizedPatterns,
            familyGroups: DISEASE_FAMILIES[pathway.key] ? groupByFamily(ranked, DISEASE_FAMILIES[pathway.key]) : [],
            askedPatternQuestionsCount: Object.keys(patternAnswers).length,
            consideredMimics: (confirmedResult?.dangerousAlternatives?.length ?? 0) > 0,
            missingInfoResolvedCount: 0,
            missingInfoTotalCount: confirmedResult?.missingInfo?.length ?? 0,
            hasConfirmationPlan: confirmationStatus === 'confirmed' || (confirmedId && pathway.differentials.find(d => d.id === confirmedId)?.requiredBeforeConfirm),
          }) : null}
          tt={tt} />
      )}

      {stage !== 'report' && stage !== 'history' && (
        <button onClick={nextStage} className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold py-3.5 rounded-xl transition">
          {tt({ ar: 'التالي', en: 'Next' })} <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
