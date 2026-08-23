import React, { useState } from 'react';
import {
  Stethoscope, ChevronLeft, ChevronRight, Eye, Zap, CircleSlash,
  Droplets, Frown, Copy, Clock, ShieldAlert, Pill, RotateCcw, Save, FileText,
  HelpCircle, AlertTriangle, Stethoscope as StethoIcon, ClipboardList, FlaskConical, Play,
} from 'lucide-react';
import { saveRxRecord, trackRecentItem } from './Core_Database'; // add saveRxRecord to db.js (see note at bottom)
import { COMPLAINT_LIBRARY, COMPLAINT_LIBRARY_NOTE } from './Data_ComplaintLibrary';
import { CLINICAL_PATHWAYS, hasClinicalPathway } from './Data_InteractiveEncounters';
import InteractiveEncounterForm from './Component_InteractiveEncounterForm';
import ClinicalStatusBadge from './Component_ClinicalStatusBadge';
import { useLanguage } from './Core_LanguageContext';
import { resolveBilingual } from './Core_Translations';

/* =========================================================================
   TREE ENGINE
   -------------------------------------------------------------------------
   Each complaint owns a tree of nodes keyed by id.
   - 'question' nodes: text + options[], each option points to the next node
   - 'diagnosis' nodes: leaf — findings, management, meds, referral urgency,
     and an optional emergencyLink pointing at the matching
     EmergencyProtocols key (for AACG / CRAO / RD / open globe / chemical)
   ========================================================================= */

export const COMPLAINTS = [
  { key: 'redEye', title: 'العين الحمراء', icon: Eye, treeStart: 'q1' },
  { key: 'blurredGradual', title: 'تشوش رؤية تدريجي', icon: Eye, treeStart: 'q1' },
  { key: 'suddenLoss', title: 'فقدان رؤية مفاجئ', icon: Zap, treeStart: 'q1' },
  { key: 'flashesFloaters', title: 'ومضات وعوائم', icon: CircleSlash, treeStart: 'q1' },
  { key: 'eyePain', title: 'ألم العين', icon: Frown, treeStart: 'q1' },
  { key: 'diplopia', title: 'ازدواج الرؤية', icon: Copy, treeStart: 'q1' },
  { key: 'wateryEye', title: 'دماع وإفرازات', icon: Droplets, treeStart: 'q1' },
  { key: 'itchyEye', title: 'حكة وحساسية', icon: Droplets, treeStart: 'q1' },
];

export const TREES = {
  // -------------------------------------------------------------- RED EYE
  redEye: {
    q1: {
      type: 'question', text: 'هل هناك ألم واضح بالعين؟',
      options: [
        { label: 'لا، احمرار/حكة/إفراز فقط', next: 'q2_nopain' },
        { label: 'نعم، ألم واضح', next: 'q2_pain' },
      ],
    },
    q2_nopain: {
      type: 'question', text: 'ما نوع الإفراز؟',
      options: [
        { label: 'مائي + حكة شديدة', next: 'd_allergic' },
        { label: 'مخاطي قيحي لاصق', next: 'd_bacterial' },
        { label: 'مائي + غدد لمفاوية متضخمة', next: 'd_viral' },
      ],
    },
    q2_pain: {
      type: 'question', text: 'هل تأثرت الرؤية أو ظهرت هالات/غثيان؟',
      options: [
        { label: 'نعم — هالات + غثيان + حدقة متوسعة', next: 'd_aacg' },
        { label: 'نعم — بؤرة بيضاء بالقرنية، يستخدم عدسات لاصقة', next: 'd_keratitis' },
        { label: 'لا تأثر بالرؤية — احمرار قطاعي مؤلم عند اللمس', next: 'q3_episcleritis' },
      ],
    },
    q3_episcleritis: {
      type: 'question', text: 'شدة الألم عند اللمس؟',
      options: [
        { label: 'خفيف، يتحرك مع محلول فينيل إيفرين', next: 'd_episcleritis' },
        { label: 'شديد + ألم ليلي يوقظ المريض', next: 'd_scleritis' },
      ],
    },
    d_allergic: {
      type: 'diagnosis', title: 'التهاب ملتحمة تحسسي (Allergic Conjunctivitis)',
      findings: 'حكة ثنائية الجانب، وذمة ملتحمية، تاريخ حساسية/موسمية',
      management: ['قطرة مضاد هيستامين + مثبت خلايا صارية (Olopatadine)', 'كمادات باردة', 'تجنب الفرك', 'مرطبات بدون حافظة إن استمر الجفاف'],
      referral: 'روتيني', urgency: 'low', prescriptionId: 'rx_allergic_conjunctivitis',
    },
    d_bacterial: {
      type: 'diagnosis', title: 'التهاب ملتحمة بكتيري',
      findings: 'إفراز قيحي لاصق خاصة صباحاً، غالباً أحادي الجانب البداية',
      management: ['مضاد حيوي موضعي واسع الطيف (Moxifloxacin 0.5%) لمدة 5-7 أيام', 'نظافة الجفن', 'تجنب العدسات اللاصقة حتى الشفاء التام'],
      referral: 'روتيني', urgency: 'low', prescriptionId: 'rx_bacterial_conjunctivitis',
    },
    d_viral: {
      type: 'diagnosis', title: 'التهاب ملتحمة فيروسي',
      findings: 'مائي، عقد لمفاوية أمام الأذن، غالباً يبدأ بعين وينتقل للأخرى',
      management: ['علاج داعم: كمادات باردة + مزلقات', 'تجنب نقل العدوى (نظافة اليدين، تجنب مشاركة المناشف)', 'ستيرويد موضعي فقط إذا وجدت غشاوة قرنية تحت إشراف مختص'],
      referral: 'روتيني — راقب تطور التهاب القرنية النقطي', urgency: 'low', prescriptionId: 'rx_viral_conjunctivitis',
    },
    d_aacg: {
      type: 'diagnosis', title: 'اشتباه انسداد الزاوية الحاد (AACG)',
      findings: 'ضغط عين مرتفع جداً، حدقة متوسطة غير متفاعلة، ضبابية قرنية',
      management: ['⚠️ حالة طوارئ فورية — انتقل لبروتوكول AACG الكامل'],
      referral: 'طوارئ فورية', urgency: 'critical', emergencyLink: 'aacg',
    },
    d_keratitis: {
      type: 'diagnosis', title: 'التهاب قرنية جرثومي (Microbial Keratitis)',
      findings: 'ارتشاح قرني أبيض، ألم شديد، مستخدم عدسات لاصقة غالباً',
      management: ['أوقف العدسات اللاصقة فوراً', 'مضاد حيوي مكثف موضعي (Moxifloxacin/Ofloxacin كل ساعة)', 'خذ مسحة/كشط قرني للزرع قبل بدء العلاج إن أمكن', 'تجنب الستيرويد حتى استبعاد فطري/أميبي'],
      referral: 'عاجل خلال 24 ساعة لطبيب قرنية', urgency: 'high',
    },
    d_episcleritis: {
      type: 'diagnosis', title: 'التهاب فوق الصلبة (Episcleritis)',
      findings: 'احمرار قطاعي خفيف، يتلاشى مؤقتاً مع فينيل إيفرين 2.5%',
      management: ['غالباً ذاتي الشفاء خلال 1-3 أسابيع', 'مزلقات ± NSAID موضعي إن أزعج', 'ستيرويد موضعي خفيف للحالات المزعجة'],
      referral: 'روتيني', urgency: 'low',
    },
    d_scleritis: {
      type: 'diagnosis', title: 'التهاب الصلبة (Scleritis)',
      findings: 'احمرار عميق أرجواني، ألم شديد ليلي، لا يتلاشى مع فينيل إيفرين',
      management: ['NSAID فموي كخط أول (Indomethacin)', 'قيّم لمرض مناعي ذاتي جهازي (RA, GPA, إلخ) — تحاليل ANA/RF/ANCA', 'ستيرويد جهازي إذا فشل NSAID', 'تجنب الستيرويد الموضعي وحده كعلاج نهائي'],
      referral: 'عاجل — إحالة روماتيزم + طب عيون', urgency: 'high', prescriptionId: 'rx_scleritis',
    },
  },

  // ------------------------------------------------------- BLURRED (GRADUAL)
  blurredGradual: {
    q1: {
      type: 'question', text: 'العمر والسياق؟',
      options: [
        { label: 'فوق 50 + صعوبة ليلية ووهج', next: 'd_cataract' },
        { label: 'فوق 50 + تشوه بخطوط مستقيمة (Amsler)', next: 'd_amd' },
        { label: 'سكري معروف + تدهور تدريجي', next: 'd_dr' },
        { label: 'شاب + تحسن بالنظارة/بعد راحة', next: 'd_refractive' },
      ],
    },
    d_cataract: {
      type: 'diagnosis', title: 'إعتام عدسة العين (Cataract)',
      findings: 'عتامة عدسية تدريجية، وهج ليلي، تراجع رؤية الألوان',
      management: ['قيّم درجة التأثير الوظيفي على حياة المريض', 'إحالة لجراحة الفاكو عند التأثير الوظيفي', 'حدّث الوصفة الانكسارية مؤقتاً'],
      referral: 'روتيني — حسب الأثر الوظيفي', urgency: 'low',
    },
    d_amd: {
      type: 'diagnosis', title: 'الضمور البقعي المرتبط بالعمر (AMD)',
      findings: 'Drusen، تصبغ بقعي، أو نزيف/سائل تحت الشبكية إذا رطب',
      management: ['OCT بقعي فوري لتحديد جاف/رطب', 'إذا رطب: إحالة عاجلة لحقن Anti-VEGF (Ranibizumab/Aflibercept/Bevacizumab)', 'إذا جاف: مكملات AREDS2، متابعة Amsler منزلي'],
      referral: 'رطب: عاجل خلال أيام. جاف: روتيني', urgency: 'medium',
    },
    d_dr: {
      type: 'diagnosis', title: 'اعتلال الشبكية السكري / وذمة بقعية',
      findings: 'نزيف نقطي/بقعي، إفرازات صلبة، احتمال وذمة بقعية على OCT',
      management: ['OCT بقعي + تصوير قاع موسّع', 'ضبط السكري وضغط الدم مع الفريق المعالج', 'حقن Anti-VEGF إذا وذمة بقعية مركزية', 'ليزر شبكي إذا اعتلال تكاثري'],
      referral: 'حسب الشدة — تكاثري = عاجل', urgency: 'medium',
    },
    d_refractive: {
      type: 'diagnosis', title: 'خطأ انكساري غير مصحح',
      findings: 'تحسن ملحوظ عبر Pinhole، لا علامات عضوية',
      management: ['فحص انكساري كامل (Refraction)', 'وصفة نظارة/عدسات محدثة'],
      referral: 'روتيني', urgency: 'low',
    },
  },

  // ------------------------------------------------------- SUDDEN VISION LOSS
  suddenLoss: {
    q1: {
      type: 'question', text: 'مؤلم أم غير مؤلم؟',
      options: [
        { label: 'غير مؤلم', next: 'q2_painless' },
        { label: 'مؤلم', next: 'q2_painful' },
      ],
    },
    q2_painless: {
      type: 'question', text: 'نمط فقدان الرؤية؟',
      options: [
        { label: 'ستارة سوداء متقدمة + ومضات', next: 'd_rd_link' },
        { label: 'فقدان كامل مفاجئ + RAPD', next: 'd_crao_link' },
        { label: 'فقدان مركزي جزئي مع تشوه', next: 'd_amdwet' },
      ],
    },
    q2_painful: {
      type: 'question', text: 'التفاصيل المصاحبة؟',
      options: [
        { label: 'هالات + غثيان + صداع', next: 'd_aacg2' },
        { label: 'ألم عند تحريك العين + شاب + فقدان رؤية ألوان', next: 'd_opticneuritis' },
      ],
    },
    d_rd_link: {
      type: 'diagnosis', title: 'اشتباه انفصال الشبكية', findings: 'ستارة متقدمة، عوائم كثيفة مفاجئة',
      management: ['⚠️ انتقل لبروتوكول انفصال الشبكية الكامل'], referral: 'عاجل', urgency: 'critical', emergencyLink: 'rd',
    },
    d_crao_link: {
      type: 'diagnosis', title: 'اشتباه انسداد الشريان الشبكي المركزي (CRAO)', findings: 'RAPD، شبكية شاحبة، بقعة كرزية حمراء',
      management: ['⚠️ نافذة علاج ضيقة جداً — انتقل لبروتوكول CRAO الكامل فوراً'], referral: 'طوارئ زمنية', urgency: 'critical', emergencyLink: 'crao',
    },
    d_amdwet: {
      type: 'diagnosis', title: 'نزيف/سائل تحت الشبكية (AMD رطب محتمل)',
      findings: 'تشوه مركزي (metamorphopsia)، سائل على OCT',
      management: ['OCT فوري', 'إحالة عاجلة لحقن Anti-VEGF خلال أيام'],
      referral: 'عاجل خلال أيام', urgency: 'high',
    },
    d_aacg2: {
      type: 'diagnosis', title: 'اشتباه انسداد الزاوية الحاد (AACG)', findings: 'ضغط مرتفع جداً، حدقة متوسطة',
      management: ['⚠️ انتقل لبروتوكول AACG الكامل فوراً'], referral: 'طوارئ فورية', urgency: 'critical', emergencyLink: 'aacg',
    },
    d_opticneuritis: {
      type: 'diagnosis', title: 'التهاب العصب البصري (Optic Neuritis)',
      findings: 'RAPD، ألم بحركة العين، فقدان رؤية ألوان (تشتت أحمر)، عمر 20-45 غالباً',
      management: ['MRI دماغ/مدار بصبغة (استبعاد MS)', 'ستيرويد وريدي عالي الجرعة حسب بروتوكول ONTT إذا شديد', 'إحالة أعصاب/عيون مشتركة'],
      referral: 'عاجل خلال أيام', urgency: 'high',
    },
  },

  // ------------------------------------------------------- FLASHES & FLOATERS
  flashesFloaters: {
    q1: {
      type: 'question', text: 'الطابع والتوقيت؟',
      options: [
        { label: 'عوائم كثيفة مفاجئة + ومضات ± ستارة', next: 'd_rd_flag' },
        { label: 'عوائم قليلة قديمة ومستقرة', next: 'd_pvd' },
        { label: 'ضبابية دخانية مفاجئة + سكري', next: 'd_vh' },
      ],
    },
    d_rd_flag: {
      type: 'diagnosis', title: 'اشتباه تمزق/انفصال شبكية', findings: 'عوائم مفاجئة كثيفة، ومضات، ± عيب مجال بصري',
      management: ['فحص قاع موسّع فوري مع scleral depression', '⚠️ إذا وجد انفصال: انتقل لبروتوكول انفصال الشبكية'],
      referral: 'عاجل خلال 24 ساعة', urgency: 'high', emergencyLink: 'rd',
    },
    d_pvd: {
      type: 'diagnosis', title: 'انفصال زجاجي خلفي طبيعي (PVD)',
      findings: 'فحص قاع سليم بدون تمزقات، عوائم مستقرة',
      management: ['طمأنة المريض', 'تعليمه بأعراض الإنذار (زيادة مفاجئة بالعوائم/ستارة) للعودة فوراً', 'إعادة فحص قاع بعد 4-6 أسابيع'],
      referral: 'روتيني مع إعادة فحص', urgency: 'low',
    },
    d_vh: {
      type: 'diagnosis', title: 'نزيف زجاجي (Vitreous Hemorrhage)',
      findings: 'ضبابية دخانية، صعوبة رؤية القاع، سكري/اعتلال شبكية تكاثري غالباً',
      management: ['B-scan ultrasound إذا حجب الرؤية للقاع', 'ابحث عن تمزق شبكي كامن', 'ضبط السكري/ضغط الدم', 'إحالة شبكية لتقييم الليزر/الجراحة'],
      referral: 'عاجل خلال أيام', urgency: 'high',
    },
  },

  // ------------------------------------------------------- EYE PAIN
  eyePain: {
    q1: {
      type: 'question', text: 'طبيعة الألم؟',
      options: [
        { label: 'يزداد بحركة العين + شاب', next: 'd_optic2' },
        { label: 'صداع جبهي + غثيان + هالات', next: 'd_aacg3' },
        { label: 'سطحي وخز كأن جسم غريب', next: 'd_abrasion' },
        { label: 'عميق مزمن يزداد ليلاً', next: 'd_scleritis2' },
        { label: 'حرقان/جفاف متقطع مزمن، يتحسن بالتقطير', next: 'd_dryeye' },
      ],
    },
    d_dryeye: {
      type: 'diagnosis', title: 'جفاف العين',
      findings: 'حرقان متقطع، تحسن مؤقت بالدمعة الصناعية، ± احمرار خفيف',
      management: ['دمعة صناعية بدون حافظة 4 مرات يومياً أو أكثر', 'كمادات دافئة إذا اشتبه بالتهاب غدد ميبوميان', 'قيّم للاستخدام المطول إن لم يتحسن خلال 4-6 أسابيع'],
      referral: 'روتيني', urgency: 'low', prescriptionId: 'rx_dry_eye',
    },
    d_optic2: {
      type: 'diagnosis', title: 'التهاب العصب البصري (Optic Neuritis)',
      findings: 'ألم بحركة العين، فقدان رؤية ألوان، RAPD',
      management: ['MRI دماغ/مدار', 'إحالة أعصاب/عيون', 'ستيرويد وريدي حسب الشدة'],
      referral: 'عاجل', urgency: 'high',
    },
    d_aacg3: {
      type: 'diagnosis', title: 'اشتباه انسداد الزاوية الحاد (AACG)', findings: 'صداع، غثيان، هالات، ضغط مرتفع',
      management: ['⚠️ انتقل لبروتوكول AACG الكامل فوراً'], referral: 'طوارئ فورية', urgency: 'critical', emergencyLink: 'aacg',
    },
    d_abrasion: {
      type: 'diagnosis', title: 'سحجة قرنية / جسم غريب (Corneal Abrasion/FB)',
      findings: 'تصبغ بفلوريسين، تاريخ رض بسيط أو جسم طائر',
      management: ['أزل الجسم الغريب إن وجد تحت تخدير موضعي', 'مضاد حيوي موضعي وقائي', 'سيكلوبلجيك للراحة إن كان الألم شديد', 'تجنب رقعة العين الضاغطة لدى مستخدمي العدسات اللاصقة'],
      referral: 'روتيني — متابعة خلال 24-48 ساعة', urgency: 'low', prescriptionId: 'rx_corneal_abrasion',
    },
    d_scleritis2: {
      type: 'diagnosis', title: 'التهاب الصلبة (Scleritis)', findings: 'ألم عميق ليلي، احمرار أرجواني عميق',
      management: ['NSAID فموي', 'تحاليل مناعية جهازية', 'إحالة روماتيزم إذا إيجابي'],
      referral: 'عاجل', urgency: 'high', prescriptionId: 'rx_scleritis',
    },
  },

  // ------------------------------------------------------- DIPLOPIA
  diplopia: {
    q1: {
      type: 'question', text: 'هل يختفي الازدواج بإغلاق عين واحدة؟',
      options: [
        { label: 'نعم — أحادي العين', next: 'd_monocular' },
        { label: 'لا — ثنائي العين', next: 'q2_binocular' },
      ],
    },
    q2_binocular: {
      type: 'question', text: 'مصحوب بتدلي جفن وحدقة متوسعة؟',
      options: [
        { label: 'نعم', next: 'd_cn3_pupil' },
        { label: 'لا — الحدقة طبيعية', next: 'd_cn3_sparing' },
      ],
    },
    d_monocular: {
      type: 'diagnosis', title: 'ازدواج أحادي العين',
      findings: 'يستمر الازدواج حتى بإغلاق العين الأخرى — سبب بصري وليس عصبي',
      management: ['افحص القرنية والعدسة (Cataract, irregularity)', 'جفاف العين قد يسبب ذلك — جرب مزلقات', 'صحح أي خطأ انكساري'],
      referral: 'روتيني', urgency: 'low',
    },
    d_cn3_pupil: {
      type: 'diagnosis', title: 'شلل العصب القحفي الثالث مع إصابة الحدقة',
      findings: 'تدلي جفن + حدقة متوسعة غير متفاعلة + انحراف العين للأسفل والخارج',
      management: ['⚠️ استبعد تمدد وعائي (Aneurysm) — CT/MR angiography عاجل', 'إحالة أعصاب/جراحة أعصاب فورية'],
      referral: 'طوارئ — احتمال تمدد وعائي', urgency: 'critical',
    },
    d_cn3_sparing: {
      type: 'diagnosis', title: 'شلل عصب قحفي (يحفظ الحدقة) — غالباً وعائي',
      findings: 'تدلي جفن جزئي، حدقة طبيعية، غالباً مريض سكري/ضغط',
      management: ['افحص سكر الدم وضغط الدم', 'راقب — الشفاء التلقائي متوقع خلال 3 أشهر غالباً', 'MRI إذا لم يتحسن خلال 3 أشهر أو ظهرت علامات أخرى'],
      referral: 'عاجل للتقييم الأولي، ثم متابعة', urgency: 'medium',
    },
  },

  // ------------------------------------------------------- WATERY EYE
  wateryEye: {
    q1: {
      type: 'question', text: 'الفئة العمرية والسياق؟',
      options: [
        { label: 'رضيع', next: 'd_congenital' },
        { label: 'بالغ — دماع بدون إفراز قيحي', next: 'd_acquired_nlds' },
        { label: 'بالغ — إفراز قيحي + انتفاخ عند زاوية العين الداخلية', next: 'd_dacryocystitis' },
      ],
    },
    d_congenital: {
      type: 'diagnosis', title: 'انسداد القناة الدمعية الخلقي',
      findings: 'دماع مستمر منذ الولادة، ± إفراز مخاطي بسيط',
      management: ['تدليك كيس الدمع (Crigler massage) عدة مرات يومياً', 'معظم الحالات تُشفى تلقائياً بعمر سنة', 'إحالة لتوسيع/مسبار القناة إذا استمر بعد 12 شهر'],
      referral: 'روتيني مع متابعة', urgency: 'low',
    },
    d_acquired_nlds: {
      type: 'diagnosis', title: 'انسداد القناة الدمعية المكتسب',
      findings: 'دماع مزمن بدون التهاب حاد، قد يوجد ارتجاع عند الضغط على الكيس',
      management: ['استبعد Entropion/Ectropion بالفحص', 'إحالة لتصوير القناة الدمعية (DCG) وتقييم DCR جراحي إن لزم'],
      referral: 'روتيني', urgency: 'low',
    },
    d_dacryocystitis: {
      type: 'diagnosis', title: 'التهاب كيس الدمع (Dacryocystitis)',
      findings: 'احمرار وتورم مؤلم عند الزاوية الداخلية، إفراز قيحي عند الضغط',
      management: ['مضاد حيوي فموي واسع الطيف (يغطي المكورات العنقودية/العقدية)', 'كمادات دافئة', 'تجنب مسبار القناة أثناء الالتهاب الحاد', 'إحالة لـ DCR بعد زوال الالتهاب الحاد إن تكرر'],
      referral: 'عاجل إذا امتد التهاب النسيج الخلوي المداري', urgency: 'medium',
    },
  },

  // ------------------------------------------------------- ITCHY / ALLERGIC
  itchyEye: {
    q1: {
      type: 'question', text: 'النمط والشدة؟',
      options: [
        { label: 'موسمي متكرر + تاريخ حساسية', next: 'd_seasonal' },
        { label: 'مزمن شديد عند طفل، حكة شديدة جداً', next: 'd_vkc' },
        { label: 'مرتبط باستخدام عدسات لاصقة', next: 'd_gpc' },
      ],
    },
    d_seasonal: {
      type: 'diagnosis', title: 'التهاب ملتحمة تحسسي موسمي',
      findings: 'حكة، وذمة ملتحمية خفيفة، تاريخ حساسية أنفية مصاحب غالباً',
      management: ['قطرة مضاد هيستامين + مثبت خلايا صارية (Olopatadine)', 'كمادات باردة', 'تجنب المثيرات المعروفة'],
      referral: 'روتيني', urgency: 'low', prescriptionId: 'rx_allergic_conjunctivitis',
    },
    d_vkc: {
      type: 'diagnosis', title: 'التهاب الملتحمة الربيعي (Vernal Keratoconjunctivitis)',
      findings: 'حليمات ضخمة تحت الجفن العلوي (cobblestone)، حكة شديدة جداً، قد يصيب القرنية',
      management: ['ستيرويد موضعي قصير المدى للنوبات الشديدة', 'مثبت خلايا صارية للاستخدام طويل المدى', 'سيكلوسبورين موضعي للحالات المتكررة', 'راقب القرنية لقرحة درعية (shield ulcer)'],
      referral: 'إحالة لطبيب قرنية/حساسية إذا شديد أو أثّر بالقرنية', urgency: 'medium',
    },
    d_gpc: {
      type: 'diagnosis', title: 'التهاب الملتحمة الحليمي العملاق (GPC)',
      findings: 'حليمات كبيرة تحت الجفن العلوي مرتبطة بعدسات لاصقة أو خيوط جراحية',
      management: ['أوقف استخدام العدسات اللاصقة مؤقتاً', 'مثبت خلايا صارية', 'استبدل نوع العدسة/محلول التنظيف عند العودة للاستخدام'],
      referral: 'روتيني', urgency: 'low',
    },
  },
};

const URGENCY_STYLES = {
  low:      { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', label: 'منخفضة' },
  medium:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   text: 'text-amber-400',   label: 'متوسطة' },
  high:     { bg: 'bg-orange-500/10',  border: 'border-orange-500/30',  text: 'text-orange-400',  label: 'عالية' },
  critical: { bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    text: 'text-rose-400',    label: 'حرجة' },
};

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

function ComplaintLibraryGrid({ onSelect }) {
  const { lang } = useLanguage();
  const tt = (p) => resolveBilingual(p, lang);
  return (
    <div className="space-y-3">
      <p className="text-[10.5px] text-slate-500 leading-relaxed px-1">{COMPLAINT_LIBRARY_NOTE}</p>
      <div className="grid grid-cols-2 gap-3">
        {COMPLAINT_LIBRARY.map(c => {
          const hasTree = c.linkedComplaintKey && TREES[c.linkedComplaintKey];
          const hasFullForm = hasClinicalPathway(c.key);
          return (
            <button
              key={c.key}
              onClick={() => onSelect(c)}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 p-4 rounded-2xl transition text-right flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="p-2 bg-slate-800/60 w-fit rounded-xl">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="flex gap-1">
                  {hasFullForm && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
                      {tt({ ar: 'نموذج ذكي', en: 'Smart form' })}
                    </span>
                  )}
                  {hasTree && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      {tt({ ar: 'تفاعلي', en: 'Interactive' })}
                    </span>
                  )}
                </div>
              </div>
              <h3 className="text-sm font-medium text-slate-200 leading-snug">{c.title}</h3>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BulletBlock({ icon: Icon, label, items, tone = 'text-slate-300' }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" /> {label}
      </p>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className={`text-xs leading-relaxed flex gap-2 ${tone}`}>
            <span className="text-slate-600 shrink-0">—</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ComplaintSummaryCard({ entry, onStartInteractive, onStartFullForm, onBack }) {
  const { lang } = useLanguage();
  const tt = (p) => resolveBilingual(p, lang);
  const hasTree = entry.linkedComplaintKey && TREES[entry.linkedComplaintKey];
  const hasFullForm = hasClinicalPathway(entry.key);
  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200">
        <ChevronLeft className="w-3.5 h-3.5" /> {tt({ ar: 'رجوع لقائمة الشكاوى', en: 'Back to complaint list' })}
      </button>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-100">{entry.title}</h2>
          {entry.synonyms?.length > 0 && (
            <p className="text-[10.5px] text-slate-500 mt-1">{tt({ ar: 'مرادفات', en: 'Synonyms' })}: {entry.synonyms.join('، ')}</p>
          )}
        </div>

        <BulletBlock icon={HelpCircle} label={tt({ ar: 'أسئلة التاريخ المرضي', en: 'History questions' })} items={entry.history} />
        <BulletBlock icon={AlertTriangle} label={tt({ ar: 'علامات الإنذار (Red Flags)', en: 'Red Flags' })} items={entry.redFlags} tone="text-rose-300" />
        <BulletBlock icon={StethoIcon} label={tt({ ar: 'الفحص المطلوب', en: 'Required exam' })} items={entry.requiredExam} />
        <BulletBlock icon={Eye} label={tt({ ar: 'التشخيصات التفريقية', en: 'Differential diagnoses' })} items={entry.differentials} />
        <BulletBlock icon={FlaskConical} label={tt({ ar: 'الفحوصات المساعدة', en: 'Investigations' })} items={entry.investigations} />
        <BulletBlock icon={Pill} label={tt({ ar: 'العلاج الأولي', en: 'Initial treatment' })} items={entry.initialTreatment} tone="text-emerald-300" />

        <ClinicalStatusBadge
          itemId={`complaint_${entry.key}`}
          source={tt({ ar: 'مُجمّعة من مبادئ AAO PPP / Wills Eye Manual — مرجع سريع، ليست بديلاً عن التقييم الشامل', en: 'Compiled from AAO PPP / Wills Eye Manual principles — quick reference, not a substitute for full assessment' })}
        />
      </div>

      {hasFullForm && (
        <button
          onClick={onStartFullForm}
          className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold py-3.5 rounded-xl transition"
        >
          <Play className="w-4 h-4" />
          {tt({ ar: 'ابدأ النموذج التفاعلي الكامل (اختيار → تشخيص محسوب → تقرير)', en: 'Start the full interactive form (input → computed diagnosis → report)' })}
        </button>
      )}

      {hasTree ? (
        <button
          onClick={onStartInteractive}
          className={`w-full flex items-center justify-center gap-2 text-white text-sm font-semibold py-3.5 rounded-xl transition
            ${hasFullForm ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-cyan-600 hover:bg-cyan-500'}`}
        >
          <Play className="w-4 h-4" />
          {hasFullForm
            ? tt({ ar: 'أو: شجرة الأسئلة السريعة القديمة', en: 'Or: the older quick question-tree' })
            : tt({ ar: 'ابدأ التقييم التفاعلي (شكوى ← فحص ← تشخيص ← وصفة)', en: 'Start interactive assessment (complaint ← exam ← diagnosis ← Rx)' })}
        </button>
      ) : !hasFullForm && (
        <p className="text-center text-[11px] text-slate-600 bg-slate-900/60 border border-slate-800 rounded-xl py-3 px-4">
          {tt({ ar: 'الشجرة التفاعلية الكاملة لهذي الشكوى قادمة لاحقاً — هذا الملخص جاهز للاستخدام الآن', en: 'The full interactive tree for this complaint is coming later — this summary is ready to use now' })}
        </p>
      )}
    </div>
  );
}

function Breadcrumb({ trail, onJump }) {
  if (!trail.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-500 px-1">
      {trail.map((step, i) => (
        <React.Fragment key={i}>
          <button onClick={() => onJump(i)} className="hover:text-cyan-400 transition underline decoration-dotted">
            {step.answerLabel}
          </button>
          {i < trail.length - 1 && <span>←</span>}
        </React.Fragment>
      ))}
    </div>
  );
}

function QuestionCard({ node, onAnswer }) {
  return (
    <div className="space-y-3">
      <p className="text-base font-medium text-slate-100 px-1 leading-relaxed">{node.text}</p>
      <div className="space-y-2">
        {node.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => onAnswer(opt)}
            className="w-full flex items-center justify-between bg-slate-900 border border-slate-800 hover:border-cyan-600/60 rounded-xl px-4 py-3.5 text-right transition active:bg-slate-800"
          >
            <span className="text-sm text-slate-200">{opt.label}</span>
            <ChevronLeft className="w-4 h-4 text-slate-600 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

function DiagnosisCard({ node, onSave, onOpenEmergency, onOpenPrescription, onReset }) {
  const style = URGENCY_STYLES[node.urgency] ?? URGENCY_STYLES.low;

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-100 leading-snug">{node.title}</h3>
          <span className={`shrink-0 text-[11px] px-2.5 py-1 rounded-full border font-medium ${style.bg} ${style.border} ${style.text}`}>
            {style.label}
          </span>
        </div>

        {node.findings && (
          <p className="text-xs text-slate-400 bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
            <strong className="text-slate-300">الموجودات المميزة: </strong>{node.findings}
          </p>
        )}

        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Pill className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-xs font-semibold text-slate-400">خطة الإدارة</span>
          </div>
          <ul className="space-y-1.5">
            {node.management.map((m, i) => (
              <li key={i} className="text-xs text-slate-300 leading-relaxed flex gap-2">
                <span className="text-cyan-500 shrink-0">—</span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-2 bg-slate-800/50 rounded-xl p-3">
          <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-slate-300 mb-0.5">الإحالة / المتابعة</p>
            <p className="text-xs text-slate-400">{node.referral}</p>
          </div>
        </div>

        {node.emergencyLink && (
          <button
            onClick={() => onOpenEmergency(node.emergencyLink)}
            className="w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold py-3 rounded-xl transition"
          >
            <ShieldAlert className="w-4 h-4" />
            افتح بروتوكول الطوارئ الكامل
          </button>
        )}

        {node.prescriptionId && (
          <button
            onClick={() => onOpenPrescription(node.prescriptionId)}
            className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold py-3 rounded-xl transition"
          >
            <FileText className="w-4 h-4" />
            افتح القالب الكامل في مكتبة الوصفات
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          onClick={onSave}
          className="flex-1 flex items-center justify-center gap-2 bg-cyan-600/20 border border-cyan-600/40 text-cyan-300 text-xs font-medium py-3 rounded-xl active:bg-cyan-600/30 transition"
        >
          <Save className="w-3.5 h-3.5" /> احفظ في السجل
        </button>
        <button
          onClick={onReset}
          className="flex-1 flex items-center justify-center gap-2 bg-slate-800 text-slate-300 text-xs font-medium py-3 rounded-xl active:bg-slate-700 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> شكوى جديدة
        </button>
      </div>
    </div>
  );
}

export default function ClinicFlowAssistant({ onBack, onOpenEmergencyProtocol, onOpenPrescription, initialComplaintKey = null, initialLibraryKey = null }) {
  const { lang } = useLanguage();
  const tt = (p) => resolveBilingual(p, lang);
  const initialComplaint = initialComplaintKey ? COMPLAINTS.find(c => c.key === initialComplaintKey) : null;
  const initialLibraryEntry = initialLibraryKey ? COMPLAINT_LIBRARY.find(c => c.key === initialLibraryKey) : null;
  const [activeComplaint, setActiveComplaint] = useState(initialComplaint ?? null);
  const [librarySelection, setLibrarySelection] = useState(initialLibraryEntry ?? null);
  const [showFullForm, setShowFullForm] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState(initialComplaint ? initialComplaint.treeStart : null);
  const [trail, setTrail] = useState([]); // [{ nodeId, answerLabel }]
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved

  const tree = activeComplaint ? TREES[activeComplaint.key] : null;
  const currentNode = tree && currentNodeId ? tree[currentNodeId] : null;

  const selectLibraryEntry = (entry) => {
    setLibrarySelection(entry);
    setShowFullForm(false);
  };

  const startInteractiveFromLibrary = () => {
    const complaint = COMPLAINTS.find(c => c.key === librarySelection.linkedComplaintKey);
    if (!complaint) return;
    setLibrarySelection(null);
    selectComplaint(complaint);
  };

  const backToLibraryGrid = () => {
    setLibrarySelection(null);
    setShowFullForm(false);
  };

  const selectComplaint = (complaint) => {
    setActiveComplaint(complaint);
    setCurrentNodeId(complaint.treeStart);
    setTrail([]);
    setSaveState('idle');
  };

  const handleAnswer = (option) => {
    setTrail(prev => [...prev, { nodeId: currentNodeId, answerLabel: option.label }]);
    setCurrentNodeId(option.next);
  };

  const jumpToStep = (index) => {
    const step = trail[index];
    setCurrentNodeId(step.nodeId);
    setTrail(prev => prev.slice(0, index));
  };

  const resetFlow = () => {
    setActiveComplaint(null);
    setLibrarySelection(null);
    setCurrentNodeId(null);
    setTrail([]);
    setSaveState('idle');
  };

  const handleSave = async () => {
    if (!currentNode || currentNode.type !== 'diagnosis') return;
    setSaveState('saving');
    try {
      await saveRxRecord({
        complaint: activeComplaint.title,
        diagnosis: currentNode.title,
        management: currentNode.management,
        referral: currentNode.referral,
      });
      await trackRecentItem('clinicFlow', `${activeComplaint.title} → ${currentNode.title}`, null);
      setSaveState('saved');
    } catch {
      setSaveState('idle');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center gap-3">
        <button
          onClick={activeComplaint ? resetFlow : (showFullForm ? () => setShowFullForm(false) : (librarySelection ? backToLibraryGrid : onBack))}
          className="p-1.5 text-slate-400 hover:text-slate-200"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="p-2 bg-cyan-500/10 rounded-lg">
          <Stethoscope className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">{tt({ ar: 'مسار العيادة', en: 'Clinic Flow' })}</h1>
          <p className="text-[11px] text-slate-500">
            {activeComplaint ? activeComplaint.title : librarySelection ? librarySelection.title : tt({ ar: 'اختر الشكوى الرئيسية', en: 'Select the chief complaint' })}
          </p>
        </div>
      </header>

      <main className="p-4 pb-28 max-w-2xl mx-auto space-y-4">
        {!activeComplaint && !librarySelection && (
          <ComplaintLibraryGrid onSelect={selectLibraryEntry} />
        )}

        {!activeComplaint && librarySelection && !showFullForm && (
          <ComplaintSummaryCard
            entry={librarySelection}
            onStartInteractive={startInteractiveFromLibrary}
            onStartFullForm={() => setShowFullForm(true)}
            onBack={backToLibraryGrid}
          />
        )}

        {!activeComplaint && librarySelection && showFullForm && (
          <InteractiveEncounterForm
            pathway={CLINICAL_PATHWAYS[librarySelection.key]}
            libraryEntry={librarySelection}
            onBack={() => setShowFullForm(false)}
          />
        )}

        {activeComplaint && currentNode && (
          <>
            <Breadcrumb trail={trail} onJump={jumpToStep} />
            {currentNode.type === 'question' && (
              <QuestionCard node={currentNode} onAnswer={handleAnswer} />
            )}
            {currentNode.type === 'diagnosis' && (
              <DiagnosisCard
                node={currentNode}
                onSave={handleSave}
                onOpenEmergency={onOpenEmergencyProtocol}
                onOpenPrescription={onOpenPrescription}
                onReset={resetFlow}
              />
            )}
            {currentNode.type === 'diagnosis' && saveState === 'saved' && (
              <p className="text-center text-[11px] text-emerald-400">تم الحفظ في السجل ✓</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/* saveRxRecord() and trackRecentItem() both live in db.js — no further setup needed. */
