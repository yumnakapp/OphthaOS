/**
 * gradingScalesData.js — Ophthalmology Grading Scales Reference
 * --------------------------------------------------------------------
 * Collects the grading/classification systems used constantly across
 * ophthalmic exam findings, so a grade can be looked up and applied in
 * seconds rather than half-remembered or re-derived each time.
 * Reference only — this is not a calculator; it's a lookup table.
 */

export const GRADING_SCALES = [
  {
    key: 'ac_cells',
    title: 'خلايا الحجرة الأمامية (AC Cells)',
    category: 'التهابات داخل العين',
    description: 'شدة الالتهاب داخل العين — يُقاس بعدد الخلايا الطافية بحزمة ضوء المصباح الشقي (1mm × 1mm).',
    grades: [
      { grade: '0', criteria: 'أقل من خلية واحدة' },
      { grade: '0.5+', criteria: '1-5 خلايا' },
      { grade: '1+', criteria: '6-15 خلية' },
      { grade: '2+', criteria: '16-25 خلية' },
      { grade: '3+', criteria: '26-50 خلية' },
      { grade: '4+', criteria: 'أكثر من 50 خلية' },
    ],
    source: 'SUN Working Group Classification',
  },
  {
    key: 'ac_flare',
    title: 'الوهج بالحجرة الأمامية (AC Flare)',
    category: 'التهابات داخل العين',
    description: 'يعكس تسرّب البروتين للخلط المائي نتيجة كسر حاجز الدم-العين.',
    grades: [
      { grade: '0', criteria: 'لا يوجد' },
      { grade: '1+', criteria: 'خفيف' },
      { grade: '2+', criteria: 'متوسط (تفاصيل القزحية والعدسة واضحة)' },
      { grade: '3+', criteria: 'واضح (تفاصيل القزحية والعدسة ضبابية)' },
      { grade: '4+', criteria: 'شديد (خلط مائي يشبه الفيبرين/البلازما)' },
    ],
    source: 'SUN Working Group Classification',
  },
  {
    key: 'vitreous_haze',
    title: 'عتامة الجسم الزجاجي (Vitreous Haze)',
    category: 'التهابات داخل العين',
    description: 'شدة التهاب الجزء الخلفي — تُقيَّم بمدى وضوح رؤية العصب البصري والأوعية بالمنظار غير المباشر.',
    grades: [
      { grade: '0', criteria: 'لا عتامة' },
      { grade: '0.5+', criteria: 'أثر بسيط جداً' },
      { grade: '1+', criteria: 'ضبابية خفيفة لحواف العصب/الأوعية' },
      { grade: '2+', criteria: 'ضبابية متوسطة' },
      { grade: '3+', criteria: 'شديدة — العصب البصري بالكاد يُرى' },
      { grade: '4+', criteria: 'تعذّر رؤية العصب البصري تماماً' },
    ],
    source: 'NIH/SUN Standardized Photos',
  },
  {
    key: 'roper_hall',
    title: 'تصنيف الإصابة الكيميائية (Roper-Hall)',
    category: 'إصابات وطوارئ',
    description: 'تصنيف كلاسيكي لشدة إصابات القرنية الكيميائية حسب عتامة القرنية ونقص التروية الحوفي — يحدد الإنذار.',
    grades: [
      { grade: 'I', criteria: 'إصابة ظهارية قرنية فقط، بدون نقص تروية حوفي — إنذار ممتاز' },
      { grade: 'II', criteria: 'ضبابية قرنية مع وضوح تفاصيل القزحية، نقص تروية حوفي أقل من الثلث — إنذار جيد' },
      { grade: 'III', criteria: 'فقدان كامل للظهارة، ضبابية سدوية تحجب تفاصيل القزحية، نقص تروية حوفي 1/3-1/2 — إنذار متحفظ' },
      { grade: 'IV', criteria: 'قرنية عتمة تماماً تحجب القزحية والحدقة، نقص تروية حوفي أكثر من النصف — إنذار سيئ' },
    ],
    source: 'Roper-Hall Classification, 1965',
  },
  {
    key: 'dua',
    title: 'تصنيف دوا للإصابة الكيميائية (Dua)',
    category: 'إصابات وطوارئ',
    description: 'تصنيف أحدث وأدق من Roper-Hall — يعتمد على عدد ساعات الساعة (clock hours) لإصابة الحوف ونسبة إصابة الملتحمة.',
    grades: [
      { grade: 'I', criteria: '0 ساعة حوفية، 0% ملتحمة — إنذار ممتاز' },
      { grade: 'II', criteria: '≤3 ساعات حوفية، ≤30% ملتحمة — إنذار جيد' },
      { grade: 'III', criteria: '>3-6 ساعات، >30-50% — إنذار جيد' },
      { grade: 'IV', criteria: '>6-9 ساعات، >50-75% — إنذار جيد-متحفظ' },
      { grade: 'V', criteria: '>9-12 ساعة (غير كاملة)، >75-<100% — إنذار متحفظ-سيئ' },
      { grade: 'VI', criteria: '12 ساعة كاملة + 100% ملتحمة — إنذار سيئ جداً' },
    ],
    source: 'Dua et al., 2001',
  },
  {
    key: 'dr_severity',
    title: 'شدة اعتلال الشبكية السكري (ICDR)',
    category: 'شبكية',
    description: 'المقياس السريري الدولي المبسّط لشدة اعتلال الشبكية السكري — يحدد توقيت الإحالة والليزر.',
    grades: [
      { grade: 'لا يوجد', criteria: 'لا توجد تشوهات مرئية' },
      { grade: 'خفيف (Mild NPDR)', criteria: 'أورام دقيقة (microaneurysms) فقط' },
      { grade: 'متوسط (Moderate NPDR)', criteria: 'أكثر من خفيف، أقل من شديد' },
      { grade: 'شديد (Severe NPDR)', criteria: 'قاعدة 4-2-1: نزيف >20 ببقعة بكل الأرباع الأربعة، أو تعرّج وريدي واضح بربعين، أو IRMA بارز بربع واحد على الأقل' },
      { grade: 'تكاثري (PDR)', criteria: 'أوعية دموية مستحدثة و/أو نزيف زجاجي أو ما قبل الشبكية' },
    ],
    source: 'International Clinical Diabetic Retinopathy Severity Scale',
  },
  {
    key: 'htn_retinopathy',
    title: 'اعتلال الشبكية الناتج عن ضغط الدم (Keith-Wagener-Barker)',
    category: 'شبكية',
    description: 'تصنيف تقليدي لتغيرات الشبكية بارتفاع ضغط الدم المزمن أو الخبيث.',
    grades: [
      { grade: '1', criteria: 'تضيّق وتعرّج بسيط بالشرايين' },
      { grade: '2', criteria: 'درجة 1 + تغيرات تقاطع الشرايين والأوردة (AV nicking)' },
      { grade: '3', criteria: 'درجة 2 + نزيف شبكي، بقع قطنية (cotton wool spots)، إفرازات صلبة' },
      { grade: '4', criteria: 'درجة 3 + وذمة حليمة العصب البصري (ضغط خبيث)' },
    ],
    source: 'Keith, Wagener & Barker, 1939',
  },
  {
    key: 'papilledema',
    title: 'وذمة حليمة العصب البصري (Frisén Scale)',
    category: 'عصب بصري',
    description: 'تدرّج مظهر القرص البصري بارتفاع الضغط داخل الجمجمة — مهم لمتابعة الاستجابة للعلاج.',
    grades: [
      { grade: '0', criteria: 'قرص طبيعي' },
      { grade: '1', criteria: 'ضبابية خفيفة جداً بحواف القرص (أنفي، علوي، سفلي)' },
      { grade: '2', criteria: 'ضبابية كل الحواف + ارتفاع بسيط بالحافة الأنفية' },
      { grade: '3', criteria: 'حجب وعاء واحد أو أكثر عند خروجه من القرص' },
      { grade: '4', criteria: 'حجب كل الأوعية على سطح القرص، وحجب جزئي لوعاء بحافة القرص' },
      { grade: '5', criteria: 'حجب كامل لوعاء على القرص، اختفاء تجويف القرص البصري' },
    ],
    source: 'Frisén Scale, 1982',
  },
  {
    key: 'cataract_ns',
    title: 'تصلّب نواة العدسة (Nuclear Sclerosis)',
    category: 'عدسة',
    description: 'تدرّج سريري مبسّط لشدة الساد النووي — يوجّه توقيت الإحالة الجراحية.',
    grades: [
      { grade: 'NS1', criteria: 'اصفرار/ضبابية خفيفة — أثر بصري ضئيل' },
      { grade: 'NS2', criteria: 'اصفرار/ضبابية متوسطة — وهج وانخفاض حدة خفيف-متوسط' },
      { grade: 'NS3', criteria: 'تحوّل بني واضح (brunescence) — انخفاض حدة ملحوظ' },
      { grade: 'NS4', criteria: 'عتامة بنية/بيضاء كثيفة جداً — انخفاض حدة شديد، قد يصعب رؤية المنعكس الأحمر' },
    ],
    source: 'مبسّط من LOCS III',
  },
  {
    key: 'dry_eye_severity',
    title: 'شدة جفاف العين (DEWS)',
    category: 'سطح العين',
    description: 'يوجّه اختيار العلاج المناسب حسب شدة الحالة، من الدمعة الصناعية البسيطة إلى التدخلات الجراحية.',
    grades: [
      { grade: 'المستوى 1', criteria: 'أعراض خفيفة/متقطعة تحت ضغط بيئي (رياح، شاشات)، علامات ملتحمية خفيفة' },
      { grade: 'المستوى 2', criteria: 'أعراض مزعجة/مزمنة، تصبغ قرني خفيف، علامات ملتحمية خفيفة-متوسطة' },
      { grade: 'المستوى 3', criteria: 'أعراض متكررة/شبه دائمة، تصبغ قرني واضح، قد يوجد التهاب قرنية خيطي' },
      { grade: 'المستوى 4', criteria: 'أعراض شديدة/معيقة دائمة، تصبغ قرني شديد وتقرحات، تليّف وتقرّن الجفن' },
    ],
    source: 'DEWS Severity Grading Scheme',
  },
  {
    key: 'rapd_grade',
    title: 'شدة عيب الحدقة الوارد (RAPD)',
    category: 'عصب بصري',
    description: 'تقدير سريري ذاتي لشدة استجابة الحدقة أثناء اختبار الضوء المتأرجح.',
    grades: [
      { grade: 'أثر بسيط (Trace)', criteria: 'بالكاد يُلاحظ اتساع طفيف' },
      { grade: '1+', criteria: 'اتساع خفيف واضح' },
      { grade: '2+', criteria: 'اتساع متوسط' },
      { grade: '3+', criteria: 'اتساع واضح مع تأخر انقباض ملحوظ' },
      { grade: '4+ (حدقة عمياء)', criteria: 'لا استجابة مباشرة إطلاقاً، فقط استجابة توافقية من العين الأخرى' },
    ],
    source: 'تقييم سريري ذاتي — الفلاتر المحايدة (neutral density) تعطي قياساً كمياً أدق',
  },
];

export const GRADING_CATEGORIES = [...new Set(GRADING_SCALES.map(g => g.category))];
