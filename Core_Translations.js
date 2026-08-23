/**
 * i18n.js — Eye Assistant language system
 * --------------------------------------------------------------------
 * Three modes, not two:
 *   'en'    — full English
 *   'ar'    — full Arabic
 *   'mixed' — Arabic sentence structure with English clinical/technical
 *             terms left in English (how clinicians in the Gulf actually
 *             write/think — "التهاب Uveitis" not "التهاب اليوفيا").
 *
 * SCOPE NOTE: this dictionary currently covers the app SHELL — navigation,
 * headers, buttons, common labels, settings. It does NOT yet translate the
 * deep clinical content (every diagnosis node, every Rx line, every
 * emergency protocol step) — that content was originally authored directly
 * in the "mixed" style (Arabic explanation + English drug names/percentages
 * embedded), so it already partially satisfies mixed mode as-is. Fully
 * separating that content into three parallel versions is a much larger
 * content task, deliberately out of scope for this pass — same "system
 * first, content gradually" principle applied elsewhere in this project.
 */

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'mixed', label: 'Mixed — عربي + مصطلحات' },
];

const DICTIONARY = {
  // App shell
  appName: { en: 'Eye Assistant', ar: 'مساعد العيون', mixed: 'Eye Assistant' },
  searchPlaceholder: {
    en: 'Search disease, medication, symptom, calculator...',
    ar: 'بحث عن مرض، دواء، عرض، أو حاسبة...',
    mixed: 'بحث عن Disease، Medication، Symptom، أو Calculator...',
  },
  noResults: { en: 'No matches found', ar: 'لا توجد نتائج مطابقة', mixed: 'لا توجد نتائج مطابقة' },
  clearSearch: { en: 'Clear', ar: 'مسح', mixed: 'مسح' },

  // Bottom nav / module names
  navHome: { en: 'Home', ar: 'الرئيسية', mixed: 'الرئيسية' },
  navClinicFlow: { en: 'Clinic Flow', ar: 'مسار العيادة', mixed: 'Clinic Flow' },
  navMeds: { en: 'Medications', ar: 'الأدوية', mixed: 'Medications' },
  navCalculators: { en: 'Calculators', ar: 'الحاسبات', mixed: 'Calculators' },
  navEmergency: { en: 'Emergency', ar: 'الطوارئ', mixed: 'Emergency' },

  moduleClinicFlowTitle: { en: 'Clinic Flow Assistant', ar: 'مسار العيادة', mixed: 'Clinic Flow Assistant' },
  moduleClinicFlowDesc: {
    en: 'From patient complaint to examination, diagnosis and prescription',
    ar: 'من شكوى المريض إلى الفحص والتشخيص والوصفة',
    mixed: 'من الـComplaint إلى الـExam والـDiagnosis والـPrescription',
  },
  moduleRxTitle: { en: 'Prescription Library', ar: 'مكتبة الوصفات', mixed: 'Prescription Library' },
  moduleRxDesc: {
    en: 'Diagnosis → Treatment → Medication, linked together',
    ar: 'تشخيص ← علاج ← دواء، كلها مترابطة',
    mixed: 'Diagnosis ← Treatment ← Medication، كلها مترابطة',
  },
  moduleMedsTitle: { en: 'Saudi Medication Atlas', ar: 'أطلس الأدوية السعودي', mixed: 'Saudi Medication Atlas' },
  moduleMedsDesc: {
    en: 'Saudi ophthalmology drops, brands, availability and alternatives',
    ar: 'قطرات العيون السعودية، الأسماء التجارية، التوفر، والبدائل',
    mixed: 'Ophthalmology drops بالسعودية — Brands والـAvailability والبدائل',
  },
  moduleCalcTitle: { en: 'Clinical Calculators', ar: 'الحاسبات السريرية', mixed: 'Clinical Calculators' },
  moduleCalcDesc: {
    en: 'Refraction, VA, IOL and optical calculations',
    ar: 'حسابات الانكسار، حدة الإبصار، IOL، والبصريات',
    mixed: 'Refraction وVA وIOL — حسابات بصرية',
  },
  moduleIOPTitle: { en: 'Target IOP Engine', ar: 'محرك ضغط العين المستهدف', mixed: 'Target IOP Engine' },
  moduleIOPDesc: {
    en: 'Risk-based glaucoma target recommendation',
    ar: 'توصية ضغط العين المستهدف حسب عوامل الخطورة',
    mixed: 'توصية Target IOP حسب Risk factors الجلوكوما',
  },
  moduleEmergencyTitle: { en: 'Emergency Protocols', ar: 'بروتوكولات الطوارئ', mixed: 'Emergency Protocols' },
  moduleEmergencyDesc: {
    en: 'Rapid ophthalmology emergency pathways',
    ar: 'مسارات سريعة لطوارئ العيون',
    mixed: 'مسارات سريعة لـOphthalmology Emergencies',
  },
  moduleTestsTitle: { en: 'Clinical Tests Reference', ar: 'دليل الفحوصات السريرية', mixed: 'Clinical Tests Reference' },
  moduleTestsDesc: {
    en: 'What each exam technique is for, and how to perform it',
    ar: 'كل فحص: لماذا تستخدمه، وكيف تُجريه',
    mixed: 'كل Test: لماذا وكيف تُجريه',
  },
  moduleGradingTitle: { en: 'Grading Scales', ar: 'معايير التصنيف والدرجات', mixed: 'Grading Scales' },
  moduleGradingDesc: {
    en: 'Severity classification lookup — AC cells, DR, burns, and more',
    ar: 'مرجع سريع لدرجات الشدة — خلايا الحجرة، اعتلال الشبكية، الحروق، وغيرها',
    mixed: 'مرجع سريع للـGrading — AC cells وDR والحروق وغيرها',
  },
  moduleSSTitle: { en: 'Symptoms & Signs', ar: 'الأعراض والعلامات', mixed: 'Symptoms & Signs' },
  moduleSSDesc: {
    en: 'Sorted glossary of ophthalmic symptoms and signs with key differentials',
    ar: 'قاموس مفرز للأعراض والعلامات مع التشخيصات المحتملة الرئيسية',
    mixed: 'قاموس مفرز لـSymptoms وSigns مع الـDifferentials الرئيسية',
  },

  recentlyUsed: { en: 'Recently Used Tools', ar: 'الأدوات المستخدمة مؤخراً', mixed: 'الأدوات المستخدمة مؤخراً' },
  statDraft: { en: 'Draft', ar: 'مسودة', mixed: 'Draft' },
  statReviewed: { en: 'Reviewed', ar: 'مُراجَع', mixed: 'Reviewed' },
  statVerified: { en: 'Verified', ar: 'مُعتمَد', mixed: 'Verified' },

  // Common actions
  back: { en: 'Back', ar: 'رجوع', mixed: 'رجوع' },
  save: { en: 'Save', ar: 'حفظ', mixed: 'حفظ' },
  cancel: { en: 'Cancel', ar: 'إلغاء', mixed: 'إلغاء' },
  edit: { en: 'Edit', ar: 'تحرير', mixed: 'Edit' },
  delete: { en: 'Delete', ar: 'حذف', mixed: 'حذف' },
  settings: { en: 'Settings', ar: 'الإعدادات', mixed: 'Settings' },
  editModeOn: {
    en: 'Edit Mode is on — edit icons are visible everywhere. Any edit resets status to Draft.',
    ar: 'وضع التحرير مفعّل — أيقونات التعديل ظاهرة في كل مكان. أي تعديل يعيد الحالة إلى مسودة.',
    mixed: 'Edit Mode مفعّل — أي تعديل يرجّع الـStatus إلى Draft تلقائياً.',
  },
  language: { en: 'Language', ar: 'اللغة', mixed: 'Language' },
};

/**
 * @param {string} key
 * @param {'en'|'ar'|'mixed'} lang
 */
export function t(key, lang) {
  const entry = DICTIONARY[key];
  if (!entry) return key; // fail loud-ish in dev, but never crash the UI
  return entry[lang] ?? entry.ar ?? key;
}

export function getTextDirection(lang) {
  return lang === 'en' ? 'ltr' : 'rtl';
}

/**
 * Resolves a bilingual clinical-content pair ({ ar, en }) against the active
 * language. Unlike the UI-chrome dictionary above, 'mixed' mode falls back
 * to Arabic for clinical content — the mixed-mode philosophy (Arabic prose +
 * English technical terms) applies to authored UI strings, not to a binary
 * ar/en content pair with no in-between version.
 * @param {{ar: string, en: string}} pair
 * @param {'en'|'ar'|'mixed'} lang
 */
export function resolveBilingual(pair, lang) {
  if (!pair) return '';
  if (lang === 'en') return pair.en ?? pair.ar ?? '';
  return pair.ar ?? pair.en ?? '';
}
