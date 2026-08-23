import React, { useState } from 'react';
import {
  AlertTriangle, ChevronLeft, ChevronDown, Eye, Droplets,
  ShieldAlert, CircleSlash, Zap, Clock, Stethoscope, FlaskConical, PhoneCall,
  Pencil, X,
} from 'lucide-react';
import { useContentOverride } from './Core_UseContentOverride';
import { useEditMode } from './Core_EditModeContext';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';

/* =========================================================================
   CLINICAL REFERENCE DATA
   Structured: Recognition -> Immediate Steps -> Investigations -> Referral
   Sourced in spirit from Wills Eye Manual / AAO emergency algorithms —
   condensed for point-of-care speed, not exhaustive teaching text.
   ========================================================================= */

export const PROTOCOLS = [
  {
    key: 'aacg',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Acute Angle Closure Glaucoma chapter; AAO PPP — Primary Angle Closure',
    title: 'انسداد الزاوية الحاد (Acute Angle Closure)',
    subtitle: 'Acute Angle Closure Glaucoma',
    icon: Eye,
    color: 'rose',
    urgency: 'طوارئ فورية — دقائق إلى ساعة',
    recognition: [
      'ألم شديد بالعين + صداع + غثيان/قيء',
      'رؤية هالات حول الأضواء، تشوش مفاجئ',
      'احمرار محيط القرنية (ciliary flush)',
      'حدقة متوسطة الاتساع وغير متفاعلة، ضبابية القرنية',
      'ضغط العين مرتفع جداً غالباً > 40-50 mmHg',
    ],
    immediate: [
      'قياس IOP فوراً بكلا العينين',
      'Acetazolamide 500mg وريدي أو فموي (إن لم يكن هناك حساسية سلفا/فشل كلوي)',
      'Timolol 0.5% + Apraclonidine 1% + Pilocarpine 2% (أزرق) موضعياً',
      'قطرة ستيرويد موضعي (Prednisolone acetate 1%) كل 15 دقيقة × 4',
      'أعد قياس IOP بعد 30-60 دقيقة',
    ],
    notRecommended: [
      'وضعية الاستلقاء الظهري وتجنب الغرف المظلمة — ذُكرت تقليدياً بمراجع قديمة لكن بدون سند علمي كافٍ كخطوة علاجية؛ لا تعتمدي عليها ولا تؤخّري بها العلاج الدوائي الفعلي لخفض الضغط',
    ],
    investigations: [
      'Gonioscopy لكلا العينين بمجرد انخفاض الالتهاب',
      'فحص العين الأخرى (خطر AACG ثنائي الجانب)',
      'قياس عمق الحجرة الأمامية (AS-OCT إن توفر)',
    ],
    referral: 'إحالة فورية لجراحة الليزر (LPI) خلال 24-48 ساعة بعد كسر النوبة — لا تؤجل',
  },
  {
    key: 'chemical',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Chemical Burn chapter',
    title: 'الإصابة الكيميائية (Chemical Injury)',
    subtitle: 'Chemical Burn — Alkali / Acid',
    icon: Droplets,
    color: 'amber',
    urgency: 'طوارئ فورية — الغسيل قبل أي فحص',
    recognition: [
      'تاريخ تعرض لمادة كيميائية (قلوي أسوأ من حمضي)',
      'قيّم درجة الإصابة: شفافية القرنية، نقص التروية الحوفي (limbal ischemia)',
      'تصنيف Roper-Hall / Dua إن أمكن بعد الغسيل',
    ],
    immediate: [
      '⚠️ الغسيل الفوري أولوية مطلقة قبل أي شيء آخر — لا تنتظر الفحص',
      'محلول ملحي أو رنجر لاكتات، 1-2 لتر خلال 30 دقيقة على الأقل',
      'استمر حتى pH = 7 (اختبر بورقة عباد الشمس بعد 5-10 دقائق من التوقف)',
      'أزل أي جسيمات صلبة من القبو الملتحمي (double eversion)',
      'قطرة سيكلوبلجيك (Cyclopentolate 1%) لتخفيف الألم والتشنج',
      'مضاد حيوي موضعي وقائي + ستيرويد موضعي إن لم يكن هناك ذوبان قرني',
      'مسكن ألم فموي',
    ],
    investigations: [
      'قياس pH كل 5-10 دقائق أثناء الغسيل',
      'فحص IOP بعد استقرار الإصابة (قد يرتفع)',
      'توثيق درجة نقص التروية الحوفي بالصور',
    ],
    referral: 'إحالة عاجلة لطبيب قرنية إذا Grade III-IV (Roper-Hall) أو نقص تروية حوفي > 50%',
  },
  {
    key: 'openglobe',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Open Globe Injury chapter',
    title: 'ثقب مقلة العين (Open Globe)',
    subtitle: 'Open Globe / Ruptured Globe',
    icon: ShieldAlert,
    color: 'rose',
    urgency: 'طوارئ جراحية — احمِ العين ولا تفحصها',
    recognition: [
      'تاريخ رض حاد أو جسم حاد/طلق ناري',
      'حجرة أمامية ضحلة أو عميقة بشكل غير طبيعي',
      'حدقة على شكل دمعة (peaked pupil) تشير لاتجاه الثقب',
      'نزيف تحت الملتحمة شديد أو خروج محتويات داخل العين',
      'انخفاض حاد وشديد في حدة الإبصار',
    ],
    immediate: [
      '🚫 لا تضغط على العين إطلاقاً — تجنب Tonometry وGonioscopy وأي محلول موضعي',
      'ضع واقي عين صلب (Fox shield) وليس ضمادة ضاغطة',
      'NPO فوراً (تحضير للتخدير العام)',
      'مضاد حيوي وريدي واسع الطيف (تغطية Bacillus/Gram negative)',
      'مضاد للقيء والغثيان (تجنب زيادة الضغط داخل العين)',
      'تحديث لقاح التيتانوس إذا لزم',
      'مسكن ألم دون NSAIDs (تجنب تأثيرها على الصفائح قبل الجراحة)',
    ],
    investigations: [
      'CT مداري بدون صبغة (تجنب MRI إذا اشتبه بجسم معدني)',
      'تجنب B-scan ultrasound إذا كان الثقب واضحاً (قد يزيد الضغط)',
      'توثيق حدة الإبصار الأولية (مهم إنذارياً وقانونياً)',
    ],
    referral: 'إحالة جراحية فورية — إصلاح خلال 24 ساعة (الأفضل < 6-12 ساعة لتقليل خطر العدوى)',
  },
  {
    key: 'rd',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Retinal Detachment chapter; AAO PPP — Posterior Vitreous Detachment, Retinal Breaks and Lattice Degeneration',
    title: 'انفصال الشبكية (Retinal Detachment)',
    subtitle: 'Rhegmatogenous Retinal Detachment',
    icon: CircleSlash,
    color: 'amber',
    urgency: 'عاجل — ساعات إلى أيام حسب حالة البقعة',
    recognition: [
      'ومضات ضوئية (photopsia) + عوائم مفاجئة كثيفة',
      'ستارة سوداء تتقدم في مجال الرؤية المحيطي',
      'انخفاض حدة الإبصار إذا وصل الانفصال للبقعة (macula-off)',
      'فحص قاع العين الموسّع: انفصال مرتفع رمادي مع طيات',
      'ابحث عن تمزقات الشبكية الحوفية (indirect ophthalmoscopy + scleral depression)',
    ],
    immediate: [
      'حدد ما إذا كانت البقعة سليمة (macula-on) أو مصابة (macula-off) — يحدد الاستعجال',
      'وضعية الرأس: أنزل الرأس باتجاد الفقاعة الغازية إن وُجدت لاحقاً (بعد الجراحة)',
      'قيّد النشاط البدني الشاق حتى الجراحة',
      'لا حاجة لعلاج دوائي طارئ — التدخل جراحي',
    ],
    investigations: [
      'B-scan ultrasound إذا كانت الرؤية للقاع محجوبة (نزيف زجاجي)',
      'OCT للبقعة لتقييم حالتها',
      'رسم تفصيلي لموقع التمزقات ومدى الانفصال (Goldmann-Larsson chart)',
    ],
    referral: 'Macula-on: إحالة جراحية عاجلة خلال 24 ساعة. Macula-off: خلال أيام قليلة (لا يزال إسعافياً لكن أقل استعجالاً من macula-on)',
  },
  {
    key: 'crao',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Central Retinal Artery Occlusion chapter; AHA/ASA acute stroke pathway principles',
    title: 'انسداد الشريان الشبكي المركزي (CRAO)',
    subtitle: 'Central Retinal Artery Occlusion',
    icon: Zap,
    color: 'rose',
    urgency: 'طوارئ زمنية — نافذة العلاج ضيقة جداً (< 4.5 ساعة مثالياً)',
    recognition: [
      'فقدان رؤية مفاجئ غير مؤلم وشديد في عين واحدة',
      'حدقة أفرنتية نسبية (RAPD) بارزة',
      'شبكية شاحبة وذمة مع بقعة "كرزية حمراء" (cherry-red spot)',
      'قد تكون شرايين ضيقة ومقطعة (box-carring)',
      '⚠️ استبعد التهاب الشرايين الصدغي (GCA) — اسأل عن صداع صدغي، ألم مضغ، ألم عضلي',
    ],
    immediate: [
      'إذا الأعراض < 4.5 ساعة: أحِله فوراً لغرفة طوارئ مجهزة (سكتة دماغية) لتقييم tPA',
      'تدليك العين الرقمي المتقطع (10 ثوانٍ ضغط / 10 ثوانٍ إفلات) أثناء التحويل',
      'خفض IOP فوري: Timolol 0.5% + Acetazolamide 500mg وريدي',
      'إذا اشتبه GCA: ابدأ Methylprednisolone وريدي فوراً قبل نتيجة الخزعة — لا تنتظر',
    ],
    notRecommended: [
      'إعادة التنفس داخل كيس ورقي (لزيادة CO2 وتوسيع الشرايين) — ذُكرت تقليدياً بالمراجع لكنها غير مسندة بأدلة كافية وقد تحمل مخاطر؛ لا تعتمدي عليها ولا تدعيها تؤخّر التحويل العاجل لمركز السكتة الدماغية',
    ],
    investigations: [
      'ESR + CRP فوراً إذا اشتبه GCA (عمر > 50)',
      'تقييم قلبي وعائي عاجل (مصدر الصمة) — نفس بروتوكول السكتة الدماغية',
      'فحص دوبلر للشرايين السباتية',
      'خزعة الشريان الصدغي إذا اشتبه GCA (لا تؤخر الستيرويد لأجلها)',
    ],
    referral: 'إحالة فورية لطوارئ السكتة الدماغية (Stroke Protocol) — CRAO مؤشر خطر سكتة دماغية وشيكة',
  },
];

const colorMap = {
  rose:  { bg: 'bg-rose-500/10',  border: 'border-rose-500/30',  text: 'text-rose-400',  solid: 'bg-rose-600' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', solid: 'bg-amber-600' },
};

function ProtocolEditForm({ protocol, onSave, onCancel }) {
  const [recognition, setRecognition] = useState(protocol.recognition.join('\n'));
  const [immediate, setImmediate] = useState(protocol.immediate.join('\n'));
  const [investigations, setInvestigations] = useState(protocol.investigations.join('\n'));
  const [notRecommended, setNotRecommended] = useState((protocol.notRecommended || []).join('\n'));
  const [referral, setReferral] = useState(protocol.referral);

  const splitLines = (text) => text.split('\n').map(s => s.trim()).filter(Boolean);

  const handleSave = () => onSave({
    recognition: splitLines(recognition),
    immediate: splitLines(immediate),
    investigations: splitLines(investigations),
    notRecommended: splitLines(notRecommended),
    referral,
  });

  return (
    <div className="px-4 pb-4 space-y-3 border-t border-violet-600/30 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-violet-300">تحرير: {protocol.title}</p>
        <button onClick={onCancel} className="p-1 text-slate-500 hover:text-slate-300"><X className="w-4 h-4" /></button>
      </div>
      <p className="text-[10.5px] text-slate-500">سطر واحد لكل نقطة.</p>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">التعرف على الحالة</label>
        <textarea value={recognition} onChange={(e) => setRecognition(e.target.value)} rows={4}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">الخطوات الفورية</label>
        <textarea value={immediate} onChange={(e) => setImmediate(e.target.value)} rows={4}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">الفحوصات المطلوبة</label>
        <textarea value={investigations} onChange={(e) => setInvestigations(e.target.value)} rows={3}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 resize-none" />
      </div>
      <div>
        <label className="text-[11px] text-amber-400 block mb-1">⚠ ممارسات لا يُعتمد عليها كحل أساسي (اختياري)</label>
        <textarea value={notRecommended} onChange={(e) => setNotRecommended(e.target.value)} rows={2}
          placeholder="مثال: ممارسة تقليدية مذكورة بالمراجع لكن بدون سند علمي كافٍ..."
          className="w-full bg-slate-950 border border-amber-900/50 rounded-lg p-2.5 text-xs text-slate-200 resize-none placeholder:text-slate-600" />
      </div>
      <div>
        <label className="text-[11px] text-slate-500 block mb-1">الإحالة</label>
        <input value={referral} onChange={(e) => setReferral(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200" />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={handleSave} className="flex-1 bg-cyan-600 text-white text-xs font-semibold py-2.5 rounded-lg">حفظ</button>
        <button onClick={onCancel} className="flex-1 bg-slate-800 text-slate-300 text-xs font-medium py-2.5 rounded-lg">إلغاء</button>
      </div>
    </div>
  );
}

function ProtocolCard({ protocol: baseProtocol, isOpen, onToggle }) {
  const { editMode } = useEditMode();
  const { merged: protocol, isEdited, save, loaded } = useContentOverride(`em_${baseProtocol.key}`, baseProtocol);
  const [isEditing, setIsEditing] = useState(false);
  const Icon = baseProtocol.icon; // icon component isn't serializable — always from base
  const c = colorMap[baseProtocol.color];

  const handleSaveEdit = async (fields) => {
    await save(fields);
    setIsEditing(false);
  };

  return (
    <div className={`rounded-2xl border ${c.border} bg-slate-900 overflow-hidden`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-4 text-right active:bg-slate-800/60 transition"
      >
        <div className={`p-2.5 rounded-xl ${c.bg} shrink-0`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-slate-100 truncate">{protocol.title}</h3>
          <p className="text-[11px] text-slate-500 truncate">{protocol.subtitle}</p>
        </div>
        {editMode && (
          <span
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); if (!isOpen) onToggle(); }}
            className="p-1.5 rounded-lg bg-violet-500/10 border border-violet-600/40 text-violet-300 shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </span>
        )}
        <ChevronDown className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && isEditing && (
        <ProtocolEditForm protocol={protocol} onSave={handleSaveEdit} onCancel={() => setIsEditing(false)} />
      )}

      {isOpen && !isEditing && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-800 pt-4">
          <div className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-xl ${c.bg} ${c.text} border ${c.border}`}>
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {protocol.urgency}
          </div>

          <ProtocolSection icon={Eye} label="التعرف على الحالة" items={protocol.recognition} />
          <ProtocolSection icon={Zap} label="الخطوات الفورية" items={protocol.immediate} emphasized />
          <ProtocolSection icon={FlaskConical} label="الفحوصات المطلوبة" items={protocol.investigations} />

          {protocol.notRecommended?.length > 0 && (
            <div className="bg-amber-500/5 border border-amber-500/25 rounded-xl p-3 space-y-1.5">
              <p className="text-[11px] font-semibold text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> ⚠ ممارسات مذكورة تقليدياً — لا يُعتمد عليها كحل أساسي
              </p>
              {protocol.notRecommended.map((item, i) => (
                <p key={i} className="text-[11px] text-amber-200/80 leading-relaxed">{item}</p>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 bg-slate-800/50 rounded-xl p-3">
            <PhoneCall className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-cyan-400 mb-0.5">الإحالة</p>
              <p className="text-xs text-slate-300 leading-relaxed">{protocol.referral}</p>
            </div>
          </div>

          {loaded && (
            <ClinicalStatusBadge itemId={`em_${baseProtocol.key}`} source={protocol.evidenceSource} edited={isEdited} />
          )}
        </div>
      )}
    </div>
  );
}

function ProtocolSection({ icon: Icon, label, items, emphasized }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon className="w-3.5 h-3.5 text-slate-500" />
        <span className="text-xs font-semibold text-slate-400">{label}</span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li
            key={i}
            className={`text-xs leading-relaxed flex gap-2 ${emphasized ? 'text-slate-200' : 'text-slate-400'}`}
          >
            <span className={`shrink-0 ${emphasized ? 'text-amber-400' : 'text-slate-600'}`}>
              {emphasized ? '●' : '—'}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function EmergencyProtocols({ onBack, initialOpenKey = null }) {
  const [openKey, setOpenKey] = useState(initialOpenKey);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-200">
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <div className="p-2 bg-rose-500/10 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">طوارئ العيون</h1>
          <p className="text-[11px] text-slate-500">Emergency Protocols — Fast Access Triage</p>
        </div>
      </header>

      <main className="p-4 pb-28 max-w-2xl mx-auto space-y-3">
        {PROTOCOLS.map(p => (
          <ProtocolCard
            key={p.key}
            protocol={p}
            isOpen={openKey === p.key}
            onToggle={() => setOpenKey(openKey === p.key ? null : p.key)}
          />
        ))}

        <p className="text-[10px] text-slate-600 leading-relaxed px-1 pt-2">
          بروتوكولات مكثفة لسرعة الوصول أثناء العيادة — بُنيت بروح Wills Eye Manual وAAO، وليست بديلاً عن التقييم
          الشامل. راجع دائماً السياسات المحلية للمستشفى وقنوات الإحالة المتاحة.
        </p>
      </main>
    </div>
  );
}
