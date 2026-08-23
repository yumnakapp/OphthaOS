/**
 * prescriptionsData.js — Eye Assistant Prescription Library
 * --------------------------------------------------------------------
 * This is the missing link the user flagged: Presentation → Clinic Flow's
 * differential → Confirmed Diagnosis → Prescription Template → Medication
 * Atlas. Every Rx line here points at a medicationId from medsData.js so
 * the Medication Atlas can show "used in" back-links automatically.
 *
 * Architecture pass: only 8 representative templates, covering the most
 * common outpatient presentations + the clinical testing scenarios list.
 * Do not bulk-populate further without direction.
 */

/**
 * @typedef {object} RxLine
 * @property {'firstLine'|'alternative'|'adjunct'} role
 * @property {string|null} medicationId — id from medsData.js, or null if the
 *   drug isn't in the Atlas yet (use freeText instead — keeps the template
 *   useful without forcing premature Atlas entries)
 * @property {string} [freeText] — drug name/description when medicationId is null
 * @property {string} dose
 * @property {string} frequency
 * @property {string} duration
 * @property {string} [note]
 */

/**
 * @typedef {object} Prescription
 * @property {string} id
 * @property {string} diagnosis — Arabic display name
 * @property {string} diagnosisEn
 * @property {string[]} presentationTags — matches ClinicFlowAssistant complaint keys
 * @property {RxLine[]} lines
 * @property {string} evidenceSource — citation shown on the Clinical Validation Status widget
 * @property {string[]} symptoms — what the patient reports
 * @property {string[]} signs — exam findings supporting the diagnosis
 * @property {string[]} relevantHistory — questions worth asking for this diagnosis
 * @property {string[]} patientCounseling — education/counseling points for the patient
 * @property {string} followUp
 * @property {string} clinicalNotesPlaceholder — guidance text shown when no
 *   personal note has been saved yet (actual notes persist via db.js)
 */

/** @type {Prescription[]} */
export const PRESCRIPTIONS = [
  {
    id: 'rx_anterior_uveitis',
    evidenceSource: 'AAO Preferred Practice Pattern — Uveitis; Wills Eye Manual, 9th Ed.',
    symptoms: ['ألم عميق بالعين', 'احمرار', 'حساسية شديدة للضوء (photophobia)', 'تشوش رؤية خفيف'],
    signs: ['احمرار حول القرنية (ciliary flush)', 'خلايا وتوهج بالحجرة الأمامية (cells & flare)', 'ترسبات قرنية خلفية (KPs) إن وجدت', 'حدقة ضيقة أو غير منتظمة الشكل'],
    relevantHistory: ['نوبات سابقة مشابهة؟', 'أمراض مناعية ذاتية معروفة (التهاب مفاصل، صدفية، التهاب أمعاء)؟', 'تاريخ التهاب فقار لاصق؟', 'رض حديث بالعين؟'],
    patientCounseling: ['اشرحي أن الالتهاب داخلي وليس عدوى، والقطرة ستيرويد وليست مضاد حيوي', 'حذّري من إيقاف القطرة فجأة حتى مع تحسن الأعراض — التخفيف يكون تدريجياً', 'اطلبي المراجعة فوراً إذا زاد الألم أو التشوش رغم العلاج', 'إذا تكررت النوبات، ناقشي احتمال إحالة لتقييم مناعي جهازي'],
    diagnosis: 'التهاب القزحية الأمامي',
    diagnosisEn: 'Anterior Uveitis',
    presentationTags: ['redEye', 'eyePain'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_prednisolone_acetate',
        dose: 'قطرة واحدة', frequency: 'كل ساعة أثناء الاستيقاظ لأول 1-3 أيام حسب الشدة، ثم قلّل تدريجياً',
        duration: '2-6 أسابيع مع تخفيف تدريجي — لا توقف فجأة',
      },
      {
        role: 'adjunct', medicationId: 'med_cyclopentolate',
        dose: 'قطرة واحدة', frequency: 'مرتين إلى ثلاث يومياً', duration: 'حتى هدوء الالتهاب',
        note: 'يخفف الألم من تشنج الجسم الهدبي ويمنع التصاقات الحدقة الخلفية',
      },
      {
        role: 'alternative', medicationId: null, freeText: 'Difluprednate 0.05% (Durezol)',
        dose: 'قطرة واحدة', frequency: 'حسب الشدة', duration: 'كبديل أقوى في الحالات الشديدة',
      },
    ],
    followUp: '3-7 أيام حسب الشدة، ثم تباعد حسب الاستجابة',
    clinicalNotesPlaceholder: 'مساحتك: متى تشك بسبب جهازي؟ متى تطلب تحاليل (HLA-B27, ACE, CXR)؟',
  },
  {
    id: 'rx_bacterial_conjunctivitis',
    evidenceSource: 'AAO Preferred Practice Pattern — Conjunctivitis',
    symptoms: ['إفراز أصفر/أخضر لزج خاصة صباحاً', 'التصاق الجفون عند الاستيقاظ', 'احمرار بدون ألم شديد'],
    signs: ['إفراز مخاطي قيحي واضح', 'احمرار ملتحمي منتشر', 'غالباً أحادي الجانب بالبداية'],
    relevantHistory: ['تلامس مع شخص مصاب؟', 'استخدام عدسات لاصقة؟', 'مدة الأعراض؟'],
    patientCounseling: ['نظافة اليدين المتكررة وتجنب مشاركة المناشف/الوسائد', 'أوقفي العدسات اللاصقة حتى الشفاء التام', 'أكملي كورس المضاد الحيوي كاملاً حتى لو تحسنت الأعراض مبكراً', 'راجعي فوراً إذا ساءت الرؤية أو زاد الألم'],
    diagnosis: 'التهاب ملتحمة بكتيري',
    diagnosisEn: 'Bacterial Conjunctivitis',
    presentationTags: ['redEye', 'wateryEye'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_moxifloxacin',
        dose: 'قطرة واحدة', frequency: '4 مرات يومياً', duration: '5-7 أيام',
      },
      {
        role: 'alternative', medicationId: null, freeText: 'Tobramycin 0.3% أو Gentamicin 0.3%',
        dose: 'قطرة واحدة', frequency: '4 مرات يومياً', duration: '5-7 أيام', note: 'خيار أقل تكلفة',
      },
    ],
    followUp: '5-7 أيام إذا لم يتحسن، أو فوراً إذا تأثرت الرؤية',
    clinicalNotesPlaceholder: 'مساحتك: متى تأخذ مسحة للزرع؟ (مواليد، مقاومة للعلاج، شدة غير معتادة)',
  },
  {
    id: 'rx_allergic_conjunctivitis',
    evidenceSource: 'AAO Preferred Practice Pattern — Conjunctivitis',
    symptoms: ['حكة شديدة (العرض الأهم المميز)', 'دماع', 'احمرار خفيف إلى متوسط', 'تورم بالجفون أحياناً'],
    signs: ['وذمة ملتحمية (chemosis)', 'احمرار ثنائي الجانب', 'قد يصاحبه تاريخ حساسية أنفية'],
    relevantHistory: ['تاريخ حساسية موسمية أو ربو أو إكزيما؟', 'تعرض حديث لمثير معروف (حيوانات أليفة، غبار، عطور)؟', 'استخدام عدسات لاصقة؟'],
    patientCounseling: ['تجنبي فرك العين رغم الحكة — الفرك يزيد الالتهاب', 'كمادات باردة تخفف الحكة فورياً', 'حددي المثير وتجنبيه قدر الإمكان', 'القطرة تعطي أفضل نتيجة بالاستخدام المنتظم وقت الموسم، وليس فقط عند الأعراض'],
    diagnosis: 'التهاب ملتحمة تحسسي',
    diagnosisEn: 'Allergic Conjunctivitis',
    presentationTags: ['itchyEye', 'redEye'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_olopatadine',
        dose: 'قطرة واحدة', frequency: 'مرتين يومياً', duration: 'حسب استمرار التعرض للمثير، أو موسمياً',
      },
      {
        role: 'adjunct', medicationId: null, freeText: 'كمادات باردة + تجنب المثيرات المعروفة',
        dose: '', frequency: 'عند الحاجة', duration: '',
      },
    ],
    followUp: 'روتيني — عاود المراجعة إذا لم يتحسن خلال أسبوعين',
    clinicalNotesPlaceholder: 'مساحتك: هل يحتاج إحالة حساسية/مناعة عند التكرار الشديد؟',
  },
  {
    id: 'rx_viral_conjunctivitis',
    evidenceSource: 'AAO Preferred Practice Pattern — Conjunctivitis',
    symptoms: ['دماع مائي غزير', 'احمرار', 'إحساس بجسم غريب', 'قد يبدأ بعين وينتقل للثانية خلال أيام'],
    signs: ['تضخم غدد لمفاوية أمام الأذن ومؤلمة عند اللمس (علامة مميزة)', 'إفراز مائي وليس قيحي', 'قد يظهر غشاء/فيلم ملتحمي بالحالات الشديدة'],
    relevantHistory: ['عدوى تنفسية علوية حديثة؟', 'تلامس مع شخص لديه نفس الأعراض؟'],
    patientCounseling: ['شديدة العدوى — تجنبي التلامس المباشر والمناشف المشتركة لمدة ١٠-١٤ يوماً', 'لا يوجد علاج نوعي، الشفاء الطبيعي خلال ١-٣ أسابيع', 'راجعي فوراً إذا تأثرت الرؤية أو زاد الألم (احتمال إصابة قرنية مصاحبة)'],
    diagnosis: 'التهاب ملتحمة فيروسي',
    diagnosisEn: 'Viral Conjunctivitis',
    presentationTags: ['redEye', 'wateryEye'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_cmc_pf',
        dose: 'قطرة واحدة', frequency: '4 مرات يومياً أو حسب الحاجة', duration: 'حتى زوال الأعراض (7-14 يوم عادة)',
        note: 'علاج داعم فقط — لا مضاد حيوي ولا مضاد فيروسي إلا لو اشتُبه بالهربس',
      },
      {
        role: 'alternative', medicationId: 'med_acyclovir',
        dose: 'حسب البروتوكول', frequency: '5 مرات يومياً (مرهم) أو حسب الجرعة الفموية',
        duration: '7-10 أيام', note: 'فقط إذا اشتُبه بالتهاب قرنية هربسي (HSV) — ليس للفيروسي المعتاد',
      },
    ],
    followUp: 'روتيني — راقب ظهور التهاب قرنية نقطي أو غشاوة تحت الظهارة',
    clinicalNotesPlaceholder: 'مساحتك: علامات التمييز عن الهربسي التي تعتمدها سريرياً',
  },
  {
    id: 'rx_corneal_abrasion',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Corneal Abrasion chapter',
    symptoms: ['ألم حاد مفاجئ', 'دماع غزير', 'صعوبة فتح العين', 'إحساس بجسم غريب'],
    signs: ['تصبغ بفلوريسين يحدد منطقة السحجة بوضوح', 'قد يُرى جسم غريب مباشرة', 'الحدقة طبيعية عادة'],
    relevantHistory: ['كيف حدثت الإصابة بالضبط (خدش، جسم طائر، ورقة، ظفر)؟', 'كانت تلبس عدسات لاصقة وقت الإصابة؟', 'نوع المادة المسببة (نباتية = خطر عدوى فطرية أعلى)؟'],
    patientCounseling: ['لا تفركي العين إطلاقاً', 'لا تستخدمي عدسات لاصقة حتى الشفاء التام والفحص', 'الشفاء المتوقع خلال ٢٤-٤٨ ساعة للسحجات البسيطة', 'راجعي فوراً إذا زاد الألم أو ظهرت بؤرة بيضاء بالقرنية (احتمال عدوى)'],
    diagnosis: 'سحجة قرنية / جسم غريب',
    diagnosisEn: 'Corneal Abrasion / Foreign Body',
    presentationTags: ['eyePain'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_moxifloxacin',
        dose: 'قطرة واحدة', frequency: '4 مرات يومياً', duration: 'حتى الشفاء التام (عادة 3-5 أيام)',
        note: 'وقائي من العدوى، خاصة إذا كان الجسم عضوي المصدر',
      },
      {
        role: 'adjunct', medicationId: 'med_cyclopentolate',
        dose: 'قطرة واحدة', frequency: 'مرة إلى مرتين يومياً', duration: 'حتى تحسن الألم',
        note: 'للراحة من تشنج الجسم الهدبي في السحجات الكبيرة أو المؤلمة',
      },
    ],
    followUp: '24-48 ساعة للتأكد من الشفاء وعدم العدوى',
    clinicalNotesPlaceholder: 'مساحتك: متى تتجنب رقعة العين الضاغطة (مستخدمي العدسات اللاصقة)؟',
  },
  {
    id: 'rx_dry_eye',
    evidenceSource: 'AAO Preferred Practice Pattern — Dry Eye Syndrome',
    symptoms: ['حرقان', 'إحساس رملي أو وجود جسم غريب', 'تذبذب بالرؤية يتحسن مؤقتاً بالرمش', 'دماع متناقض (الجفاف نفسه يحفّز دموعاً انعكاسية)'],
    signs: ['انخفاض وقت تفكك الفيلم الدمعي (TBUT)', 'تصبغ نقطي بفلوريسين أو ليسامين أخضر', 'قد يصاحبه التهاب حافة الجفن (blepharitis)'],
    relevantHistory: ['وقت طويل أمام الشاشات؟', 'أدوية جهازية (مضادات هيستامين، مدرات بول، مضادات اكتئاب)؟', 'مرض مناعي معروف (Sjögren)؟', 'جراحة عين سابقة (ليزك، ساد)؟'],
    patientCounseling: ['استخدمي الدمعة الصناعية بانتظام حسب الجدول، وليس فقط عند الشعور بالجفاف', 'خذي فترات راحة من الشاشات (قاعدة ٢٠-٢٠-٢٠: كل ٢٠ دقيقة انظري لشيء بعيد ٢٠ ثانية)', 'كمادات دافئة يومياً إذا وُجد التهاب غدد ميبوميان', 'العلاجات الأقوى (سيكلوسبورين) تحتاج ٦-١٢ أسبوعاً لبدء الأثر — لا توقفيها مبكراً'],
    diagnosis: 'جفاف العين',
    diagnosisEn: 'Dry Eye Disease',
    presentationTags: ['eyePain', 'redEye'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_cmc_pf',
        dose: 'قطرة واحدة', frequency: '4 مرات يومياً أو أكثر حسب الشدة', duration: 'مستمر',
      },
      {
        role: 'alternative', medicationId: null, freeText: 'Cyclosporine 0.05% (Restasis) أو Lifitegrast (Xiidra)',
        dose: 'قطرة واحدة', frequency: 'مرتين يومياً', duration: 'للحالات المتوسطة-الشديدة، تحتاج 6-12 أسبوع لبدء الأثر',
      },
      {
        role: 'adjunct', medicationId: null, freeText: 'كمادات دافئة + نظافة حافة الجفن (لو وجد التهاب غدد ميبوميان)',
        dose: '', frequency: 'يومياً', duration: 'مستمر',
      },
    ],
    followUp: '4-6 أسابيع لتقييم الاستجابة',
    clinicalNotesPlaceholder: 'مساحتك: متى تفكر بسدادات القنوات الدمعية (punctal plugs)؟',
  },
  {
    id: 'rx_scleritis',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Scleritis chapter',
    symptoms: ['ألم عميق شديد يوقظ من النوم (سمة مميزة)', 'ألم يزداد بلمس العين أو تحريكها', 'احمرار عميق بلون أرجواني'],
    signs: ['احمرار لا يتلاشى مع فينيل إيفرين ٢.٥٪ (يميّزه عن Episcleritis)', 'ألم شديد عند اللمس المباشر للصلبة', 'قد يوجد ترقق بالصلبة بالحالات المتقدمة'],
    relevantHistory: ['مرض مناعي ذاتي معروف (روماتويد، GPA، لوبس)؟', 'نوبات مشابهة سابقة؟', 'أعراض جهازية (ألم مفاصل، طفح جلدي، مشاكل كلوية)؟'],
    patientCounseling: ['اشرحي أن هذا الالتهاب قد يرتبط بمرض جهازي — التحاليل مهمة حتى لو العين هي الشكوى الوحيدة', 'خذي مضاد الالتهاب مع الطعام لتقليل تهيّج المعدة', 'راجعي عاجلاً إذا زاد الألم رغم العلاج أو ظهرت أعراض جهازية جديدة'],
    diagnosis: 'التهاب الصلبة',
    diagnosisEn: 'Scleritis',
    presentationTags: ['redEye', 'eyePain'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_indomethacin_oral',
        dose: '25-50mg', frequency: '2-3 مرات يومياً مع الطعام', duration: '2-4 أسابيع حسب الاستجابة',
        note: 'راقب الأعراض الهضمية — فكر بحماية معدية مصاحبة',
      },
      {
        role: 'alternative', medicationId: null, freeText: 'ستيرويد فموي (Prednisone) إذا فشل NSAID',
        dose: 'حسب الوزن', frequency: 'مرة يومياً صباحاً', duration: 'تدريجي التخفيض',
      },
    ],
    followUp: '1-2 أسبوع + إحالة روماتيزم لتقييم مرض مناعي جهازي',
    clinicalNotesPlaceholder: 'مساحتك: قائمة التحاليل المناعية التي تطلبها كخط أول',
  },
  {
    id: 'rx_poag_initiation',
    evidenceSource: 'AAO Preferred Practice Pattern — Primary Open-Angle Glaucoma, 2020',
    symptoms: ['غالباً بدون أعراض — الجلوكوما تُلقّب بـ"اللص الصامت للبصر"', 'قد تُكتشف صدفة أثناء فحص روتيني'],
    signs: ['ضغط عين مرتفع', 'نسبة Cup/Disc متزايدة أو غير متماثلة بين العينين', 'عيب بالساحة البصرية مطابق تشريحياً للعصب'],
    relevantHistory: ['تاريخ عائلي للجلوكوما أو فقدان بصر بسببها؟', 'استخدام ستيرويد (قطرة أو جهازي) لفترة طويلة؟', 'أمراض قلبية أو رئوية (يؤثر على اختيار البيتا بلوكر)؟'],
    patientCounseling: ['اشرحي أن الهدف إيقاف أو إبطاء الضرر، وليس استعادة ما فُقد من الرؤية', 'الالتزام اليومي بالقطرة ضروري حتى بدون أعراض محسوسة', 'علّميها تقنية الانسداد الأنفي الدمعي (الضغط بزاوية العين الداخلية دقيقة بعد التقطير) لتقليل الامتصاص الجهازي', 'أكدي أهمية المتابعة الدورية حتى مع الشعور بتحسن كامل'],
    diagnosis: 'الجلوكوما مفتوحة الزاوية (بدء العلاج)',
    diagnosisEn: 'Primary Open Angle Glaucoma — Initiation',
    presentationTags: ['glaucomaFollowUp'],
    lines: [
      {
        role: 'firstLine', medicationId: 'med_latanoprost',
        dose: 'قطرة واحدة', frequency: 'مرة مساءً', duration: 'مستمر — أعد التقييم بعد 4-6 أسابيع',
      },
      {
        role: 'alternative', medicationId: 'med_timolol',
        dose: 'قطرة واحدة', frequency: 'مرتين يومياً', duration: 'إذا وُجد مانع لاستخدام البروستاجلاندين',
        note: '⚠️ تجنب في الربو/COPD/بطء القلب — احرص على الانسداد الأنفي الدمعي (punctal occlusion) لتقليل الامتصاص الجهازي',
      },
      {
        role: 'adjunct', medicationId: 'med_dorzolamide_timolol',
        dose: 'قطرة واحدة', frequency: 'مرتين يومياً', duration: 'إذا كانت الاستجابة غير كافية على العلاج الأحادي',
      },
    ],
    followUp: '4-6 أسابيع لقياس استجابة الضغط — استخدم محرك ضغط العين المستهدف لتحديد الهدف الدقيق',
    clinicalNotesPlaceholder: 'مساحتك: بروتوكولك الشخصي لتصعيد العلاج قبل التحويل لـ SLT/جراحة',
  },
];

/**
 * Given a medicationId, returns the prescriptions that reference it —
 * powers the "Used in" section on a Medication Atlas detail view.
 */
export function getPrescriptionsUsingMedication(medicationId) {
  return PRESCRIPTIONS.filter(rx => rx.lines.some(line => line.medicationId === medicationId));
}

/** Returns prescriptions matching a ClinicFlowAssistant presentation/complaint key. */
export function getPrescriptionsByPresentation(tag) {
  return PRESCRIPTIONS.filter(rx => rx.presentationTags.includes(tag));
}
