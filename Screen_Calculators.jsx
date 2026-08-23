import React, { useState, useMemo } from 'react';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';
import {
  Calculator, ChevronLeft, Ruler, Move3d, Triangle,
  BookOpenText, Eye, ScanEye,
} from 'lucide-react';
import {
  sphericalEquivalent, vertexConversion, resolvePrismComponents,
  combinePrismComponents, estimateNearAdd, snellenToOther,
  logMARToOther, suggestIOLFormula,
} from './Core_CalculatorFormulas';

export const CALCULATORS = [
  { key: 'se', title: 'المكافئ الكروي', subtitle: 'Spherical Equivalent', icon: Ruler },
  { key: 'vertex', title: 'تحويل مسافة القمة', subtitle: 'Vertex Conversion', icon: Move3d },
  { key: 'prism', title: 'تحليل المنشور', subtitle: 'Prism Diopter Breakdown', icon: Triangle },
  { key: 'nearadd', title: 'إضافة القراءة', subtitle: 'Near Addition', icon: BookOpenText },
  { key: 'va', title: 'تحويل حدة الإبصار', subtitle: 'VA Conversion', icon: Eye },
  { key: 'iol', title: 'اختيار صيغة IOL', subtitle: 'IOL Formula Selector', icon: ScanEye },
];

const USAGE_GUIDE = {
  se: {
    when: 'عند وصف نظارة أو مقارنة قوة انكسارية بين عينين، أو لتبسيط وصفة معقدة (كروي + أسطواني) لرقم واحد.',
    how: 'أدخلي القوة الكروية والأسطوانة كما هي بملف المريض — الناتج هو "القوة الفعّالة" المستخدمة غالباً في السجلات وحسابات IOL.',
  },
  vertex: {
    when: 'عند تحويل قوة النظارة (مقاسة عند مسافة قمة معيّنة، عادة ١٢-١٤mm) إلى قوة العدسة اللاصقة (مسافة قمة = صفر) أو العكس — مهم خصوصاً للقوى العالية (>٤D).',
    how: 'أدخلي القوة الأصلية ومسافتي القمة (الأصلية والجديدة بالمليمتر). للتحويل من نظارة لعدسة لاصقة، اجعلي "الجديدة" = صفر.',
  },
  prism: {
    when: 'لتحليل منشور مائل المحور إلى مكوّناته الأفقي والرأسي (مثلاً عند وصف Fresnel prism)، أو لدمج قياسين منفصلين (أفقي+رأسي) لمنشور واحد محصّل.',
    how: 'اختاري "تحليل" إذا عندك قيمة منشور واحدة بزاوية معيّنة، أو "دمج" إذا عندك قياسين منفصلين أفقي ورأسي.',
  },
  nearadd: {
    when: 'كنقطة بداية سريعة عند أول فحص لمريض presbyopia قبل تأكيد الرقم بالإطار التجريبي.',
    how: 'أدخلي عمر المريض فقط — الناتج تقديري وليس نهائي، دائماً أكّديه بالإطار التجريبي أمام المريض.',
  },
  va: {
    when: 'لتوحيد صيغة حدة الإبصار عند المقارنة بين فحوصات بأجهزة مختلفة (بعضها يعطي LogMAR وبعضها Snellen)، أو لتوثيقها بصيغة LogMAR في الأبحاث/التقارير.',
    how: 'اختاري اتجاه التحويل من الأعلى (من Snellen أو من LogMAR)، ثم عدّلي الأرقام — النتيجة تتحدث تلقائياً مع كل تغيير.',
  },
  iol: {
    when: 'قبل جراحة الساد، لتحديد أي عائلة صيغ حساب قوة العدسة داخل العين أنسب حسب طول المحور وتاريخ المريض.',
    how: 'أدخلي الطول المحوري بالمليمتر، وفعّلي أي علم ينطبق (جراحة انكسارية سابقة، قرنية مخروطية). هذا إرشاد فقط — القوة النهائية تُحسب ببرنامج القياس الحيوي (Biometry).',
  },
};

function UsageGuide({ calcKey }) {
  const guide = USAGE_GUIDE[calcKey];
  if (!guide) return null;
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
      <p className="text-slate-300"><strong className="text-cyan-400">متى تستخدمها: </strong>{guide.when}</p>
      <p className="text-slate-400"><strong className="text-slate-300">كيف: </strong>{guide.how}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SHARED FORM PRIMITIVES
// ---------------------------------------------------------------------------

function NumberField({ label, value, onChange, step = 0.25, suffix }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs text-slate-400 px-1">{label}</label>
      <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <button
          onClick={() => onChange(round(value - step))}
          className="w-11 h-11 shrink-0 text-slate-300 text-lg font-bold active:bg-slate-800"
        >−</button>
        <input
          type="number"
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '' || raw === '-') return; // mid-typing — don't snap to 0
            const parsed = parseFloat(raw);
            if (!Number.isNaN(parsed)) onChange(parsed);
          }}
          className="flex-1 bg-transparent text-center text-slate-100 font-semibold outline-none tabular-nums"
        />
        {suffix && <span className="px-2 text-xs text-slate-500 shrink-0">{suffix}</span>}
        <button
          onClick={() => onChange(round(value + step))}
          className="w-11 h-11 shrink-0 text-slate-300 text-lg font-bold active:bg-slate-800"
        >+</button>
      </div>
    </div>
  );
}
function round(n) { return Math.round(n * 100) / 100; }

function ResultBanner({ children }) {
  return (
    <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl p-4 space-y-1">
      {children}
    </div>
  );
}

function Chip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition
        ${active ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
    >
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// INDIVIDUAL CALCULATORS
// ---------------------------------------------------------------------------

function SECalculator() {
  const [sphere, setSphere] = useState(-2.0);
  const [cylinder, setCylinder] = useState(-1.0);
  const result = useMemo(() => sphericalEquivalent(sphere, cylinder), [sphere, cylinder]);

  return (
    <div className="space-y-4">
      <NumberField label="القوة الكروية (Sphere)" value={sphere} onChange={setSphere} suffix="D" />
      <NumberField label="الأسطوانة (Cylinder)" value={cylinder} onChange={setCylinder} suffix="D" />
      <ResultBanner>
        <p className="text-xs text-slate-400">المكافئ الكروي</p>
        <p className="text-2xl font-bold text-cyan-300 tabular-nums">{result.se >= 0 ? '+' : ''}{result.se} D</p>
      </ResultBanner>
    </div>
  );
}

function VertexCalculator() {
  const [power, setPower] = useState(8.0);
  const [fromV, setFromV] = useState(12);
  const [toV, setToV] = useState(0);
  const result = useMemo(() => vertexConversion(power, fromV, toV), [power, fromV, toV]);

  return (
    <div className="space-y-4">
      <NumberField label="القوة عند المسافة الأصلية" value={power} onChange={setPower} suffix="D" />
      <NumberField label="مسافة القمة الأصلية" value={fromV} onChange={setFromV} step={1} suffix="mm" />
      <NumberField label="مسافة القمة الجديدة" value={toV} onChange={setToV} step={1} suffix="mm" />
      <ResultBanner>
        <p className="text-xs text-slate-400">القوة المصححة</p>
        {result.error ? (
          <p className="text-sm text-rose-400">{result.error}</p>
        ) : (
          <p className="text-2xl font-bold text-cyan-300 tabular-nums">{result.power >= 0 ? '+' : ''}{result.power} D</p>
        )}
      </ResultBanner>
    </div>
  );
}

function PrismCalculator() {
  const [mode, setMode] = useState('resolve'); // resolve | combine
  const [prism, setPrism] = useState(10);
  const [angle, setAngle] = useState(45);
  const [h, setH] = useState(6);
  const [v, setV] = useState(4);

  const resolved = useMemo(() => resolvePrismComponents(prism, angle), [prism, angle]);
  const combined = useMemo(() => combinePrismComponents(h, v), [h, v]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Chip label="تحليل منشور مائل" active={mode === 'resolve'} onClick={() => setMode('resolve')} />
        <Chip label="دمج أفقي + رأسي" active={mode === 'combine'} onClick={() => setMode('combine')} />
      </div>

      {mode === 'resolve' ? (
        <>
          <NumberField label="قوة المنشور" value={prism} onChange={setPrism} step={0.5} suffix="Δ" />
          <NumberField label="زاوية المحور" value={angle} onChange={setAngle} step={5} suffix="°" />
          <ResultBanner>
            <p className="text-xs text-slate-400">المكوّنات</p>
            <p className="text-sm text-slate-200">أفقي: <span className="text-cyan-300 font-bold">{resolved.horizontal}Δ</span></p>
            <p className="text-sm text-slate-200">رأسي: <span className="text-cyan-300 font-bold">{resolved.vertical}Δ</span></p>
          </ResultBanner>
        </>
      ) : (
        <>
          <NumberField label="المكوّن الأفقي" value={h} onChange={setH} step={0.5} suffix="Δ" />
          <NumberField label="المكوّن الرأسي" value={v} onChange={setV} step={0.5} suffix="Δ" />
          <ResultBanner>
            <p className="text-xs text-slate-400">المنشور المحصّل</p>
            <p className="text-2xl font-bold text-cyan-300 tabular-nums">{combined.resultant}Δ</p>
            <p className="text-xs text-slate-400">بزاوية {combined.angleDegrees}°</p>
          </ResultBanner>
        </>
      )}
    </div>
  );
}

function NearAddCalculator() {
  const [age, setAge] = useState(50);
  const result = useMemo(() => estimateNearAdd(age), [age]);

  return (
    <div className="space-y-4">
      <NumberField label="عمر المريض" value={age} onChange={setAge} step={1} suffix="سنة" />
      <ResultBanner>
        <p className="text-xs text-slate-400">إضافة القراءة التقديرية</p>
        <p className="text-2xl font-bold text-cyan-300 tabular-nums">+{result.add.toFixed(2)} D</p>
        <p className="text-[11px] text-slate-500 pt-1">{result.note}</p>
      </ResultBanner>
    </div>
  );
}

function VACalculator() {
  const [mode, setMode] = useState('snellen'); // snellen | logmar
  const [numerator, setNumerator] = useState(20);
  const [denominator, setDenominator] = useState(40);
  const [logMAR, setLogMAR] = useState(0.3);

  const fromSnellen = useMemo(() => snellenToOther(numerator, denominator), [numerator, denominator]);
  const fromLogMAR = useMemo(() => logMARToOther(logMAR), [logMAR]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Chip label="من Snellen" active={mode === 'snellen'} onClick={() => setMode('snellen')} />
        <Chip label="من LogMAR" active={mode === 'logmar'} onClick={() => setMode('logmar')} />
      </div>

      {mode === 'snellen' ? (
        <>
          <NumberField label="البسط (Numerator)" value={numerator} onChange={setNumerator} step={1} suffix="/ Snellen" />
          <NumberField label="المقام (Denominator)" value={denominator} onChange={setDenominator} step={5} suffix="/ Snellen" />
          <ResultBanner>
            <p className="text-xs text-slate-400">LogMAR: <span className="text-cyan-300 font-bold">{fromSnellen.logMAR}</span></p>
            <p className="text-xs text-slate-400">عشري (Decimal): <span className="text-cyan-300 font-bold">{fromSnellen.decimal}</span></p>
          </ResultBanner>
        </>
      ) : (
        <>
          <NumberField label="LogMAR" value={logMAR} onChange={setLogMAR} step={0.1} />
          <ResultBanner>
            <p className="text-xs text-slate-400">Snellen: <span className="text-cyan-300 font-bold">20/{fromLogMAR.snellenDenominator}</span></p>
            <p className="text-xs text-slate-400">عشري (Decimal): <span className="text-cyan-300 font-bold">{fromLogMAR.decimal}</span></p>
          </ResultBanner>
        </>
      )}
    </div>
  );
}

function IOLCalculator() {
  const [al, setAl] = useState(23.5);
  const [flags, setFlags] = useState({ postRefractiveSurgery: false, keratoconus: false, steepK: false });
  const result = useMemo(() => suggestIOLFormula(al, flags), [al, flags]);

  const toggleFlag = (key) => setFlags(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="space-y-4">
      <NumberField label="الطول المحوري (Axial Length)" value={al} onChange={setAl} step={0.1} suffix="mm" />
      <div className="flex flex-wrap gap-2">
        <Chip label="جراحة انكسارية سابقة" active={flags.postRefractiveSurgery} onClick={() => toggleFlag('postRefractiveSurgery')} />
        <Chip label="قرنية مخروطية" active={flags.keratoconus} onClick={() => toggleFlag('keratoconus')} />
        <Chip label="انحناء قرني شديد" active={flags.steepK} onClick={() => toggleFlag('steepK')} />
      </div>
      <ResultBanner>
        <p className="text-xs text-slate-400">الصيغة المقترحة</p>
        <p className="text-xl font-bold text-cyan-300">{result.primary}</p>
        <p className="text-xs text-slate-400 pt-1">بدائل: {result.alternatives.join('، ')}</p>
        <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800 mt-2">{result.note}</p>
      </ResultBanner>
    </div>
  );
}

const CALCULATOR_COMPONENTS = {
  se: SECalculator,
  vertex: VertexCalculator,
  prism: PrismCalculator,
  nearadd: NearAddCalculator,
  va: VACalculator,
  iol: IOLCalculator,
};

// ---------------------------------------------------------------------------
// MAIN MODULE
// ---------------------------------------------------------------------------

export default function EssentialCalculators({ onBack, initialKey = null }) {
  const [activeKey, setActiveKey] = useState(initialKey);
  const active = CALCULATORS.find(c => c.key === activeKey);
  const ActiveComponent = activeKey ? CALCULATOR_COMPONENTS[activeKey] : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => activeKey ? setActiveKey(null) : onBack?.()} className="p-1.5 text-slate-400 hover:text-slate-200">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-amber-500/10 rounded-lg">
          <Calculator className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">الحاسبات الأساسية</h1>
          <p className="text-[11px] text-slate-500">{active ? active.subtitle : 'Essential Clinical Calculators'}</p>
        </div>
      </header>

      <main className="p-4 pb-28 max-w-2xl mx-auto">
        {!activeKey && (
          <div className="grid grid-cols-2 gap-3">
            {CALCULATORS.map(c => {
              const Icon = c.icon;
              return (
                <button
                  key={c.key}
                  onClick={() => setActiveKey(c.key)}
                  className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 p-4 rounded-2xl transition text-right flex flex-col gap-3"
                >
                  <div className="p-2.5 bg-slate-800/60 w-fit rounded-xl">
                    <Icon className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-slate-200">{c.title}</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">{c.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {ActiveComponent && (
          <div className="space-y-3">
            <UsageGuide calcKey={activeKey} />
            <ActiveComponent />
            <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 pb-1">
              <ClinicalStatusBadge
                itemId={`calc_${activeKey}`}
                source="Standard optics formulae / AAO guidance — fixed math, not user-editable; verify against source before clinical use"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
