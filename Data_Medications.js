/**
 * medsData.js — Saudi Medication Atlas schema + SAMPLE entries only
 * --------------------------------------------------------------------
 * Architecture pass. ~14 representative entries (one or two per major
 * class, plus everything the Prescription Library references) to prove
 * out the schema, search, filtering, and cross-linking. Full formulary
 * population is a deliberate later pass — do NOT bulk-add here.
 *
 * v2: added imagePlaceholder, linkedDiseases, linkedPrescriptions so a
 * doctor searching "Xalatan" sees the med, its related diagnoses, and its
 * related Rx templates — not just a formulary card in isolation.
 */

/** @typedef {'Solution'|'Suspension'|'Ointment'|'Gel'|'Injection'|'Tablet/Capsule'} MedType */
/**
 * @typedef {'Anti-glaucoma'|'Antibiotic'|'Steroid'|'NSAID'|
 *   'Antihistamine/Mast Cell Stabilizer'|'Antifungal'|'Antiviral'|
 *   'Anesthetic'|'Lubricant/Artificial Tear'|'Anti-VEGF'|'Cycloplegic/Mydriatic'|
 *   'Carbonic Anhydrase Inhibitor'} MedClass
 */

/**
 * @typedef {object} SaudiMedication
 * @property {string} id
 * @property {string} genericName
 * @property {string[]} brandNames — as commonly seen in Saudi pharmacies
 * @property {string} company
 * @property {string} concentration
 * @property {MedType} type — dosage form, drives the "Type" filter tab
 * @property {MedClass} drugClass — drives the "Class" filter tab
 * @property {string} indication — Arabic, concise, clinic-facing
 * @property {number|null} saudiPriceSR — approximate SAR, null if highly variable/hospital-only
 * @property {'متوفر بكثرة'|'متوفر بمستشفيات القطاع الخاص'|'شحيح / طلب خاص'} availability
 * @property {string[]} alternatives
 * @property {string|null} imagePlaceholder — path once bottle/box photos exist; null for now
 * @property {string[]} linkedDiseases — Arabic diagnosis names this drug treats
 * @property {string[]} linkedPrescriptions — prescriptionData.js ids that use this med
 * @property {string} evidenceSource — citation shown on the Clinical Validation Status widget
 * @property {string} [notes]
 */

/** @type {SaudiMedication[]} */
export const saudiOphthoMeds = [
  {
    id: 'med_latanoprost',
    evidenceSource: 'AAO Preferred Practice Pattern — Primary Open-Angle Glaucoma, 2020',
    genericName: 'Latanoprost',
    brandNames: ['Xalatan', 'Lataprost', 'Glauprost'],
    company: 'Pfizer / Multiple generics',
    concentration: '0.005%',
    type: 'Solution',
    drugClass: 'Anti-glaucoma',
    indication: 'الجلوكوما مفتوحة الزاوية وارتفاع ضغط العين — خط أول شائع',
    saudiPriceSR: 72.5,
    availability: 'متوفر بكثرة',
    alternatives: ['Travoprost (Travatan)', 'Bimatoprost (Lumigan)'],
    imagePlaceholder: null,
    linkedDiseases: ['الجلوكوما مفتوحة الزاوية', 'ارتفاع ضغط العين'],
    linkedPrescriptions: ['rx_poag_initiation'],
    notes: 'يُعطى مساءً — قد يسبب تغير لون القزحية وإطالة الرموش مع الاستخدام طويل الأمد',
  },
  {
    id: 'med_timolol',
    evidenceSource: 'AAO Preferred Practice Pattern — Primary Open-Angle Glaucoma, 2020',
    genericName: 'Timolol Maleate',
    brandNames: ['Timoptic', 'Betimol'],
    company: 'MSD / Multiple generics',
    concentration: '0.25% / 0.5%',
    type: 'Solution',
    drugClass: 'Anti-glaucoma',
    indication: 'الجلوكوما — بديل عند مانع لاستخدام البروستاجلاندين',
    saudiPriceSR: 30,
    availability: 'متوفر بكثرة',
    alternatives: ['Betaxolol 0.25% (انتقائي أكثر للقلب/الرئة)'],
    imagePlaceholder: null,
    linkedDiseases: ['الجلوكوما مفتوحة الزاوية'],
    linkedPrescriptions: ['rx_poag_initiation'],
    notes: '⚠️ تجنب في الربو/COPD/بطء القلب — استخدم الانسداد الأنفي الدمعي لتقليل الامتصاص الجهازي',
  },
  {
    id: 'med_dorzolamide_timolol',
    evidenceSource: 'AAO Preferred Practice Pattern — Primary Open-Angle Glaucoma, 2020',
    genericName: 'Dorzolamide + Timolol',
    brandNames: ['Cosopt'],
    company: 'MSD',
    concentration: '2%/0.5%',
    type: 'Solution',
    drugClass: 'Carbonic Anhydrase Inhibitor',
    indication: 'الجلوكوما — علاج مركب عند عدم كفاية العلاج الأحادي',
    saudiPriceSR: 94,
    availability: 'متوفر بكثرة',
    alternatives: ['Brinzolamide + Brimonidine (Simbrinza)'],
    imagePlaceholder: null,
    linkedDiseases: ['الجلوكوما مفتوحة الزاوية'],
    linkedPrescriptions: ['rx_poag_initiation'],
  },
  {
    id: 'med_moxifloxacin',
    evidenceSource: 'AAO Preferred Practice Pattern — Conjunctivitis / Bacterial Keratitis',
    genericName: 'Moxifloxacin Hydrochloride',
    brandNames: ['Vigamox', 'Moxicip'],
    company: 'Novartis / Local generics',
    concentration: '0.5%',
    type: 'Solution',
    drugClass: 'Antibiotic',
    indication: 'التهابات القرنية والملتحمة البكتيرية، وقاية ما بعد الجراحة',
    saudiPriceSR: 61,
    availability: 'متوفر بكثرة',
    alternatives: ['Levofloxacin (Oftaquix)', 'Gatifloxacin'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب ملتحمة بكتيري', 'سحجة قرنية / جسم غريب', 'التهاب قرنية جرثومي'],
    linkedPrescriptions: ['rx_bacterial_conjunctivitis', 'rx_corneal_abrasion'],
  },
  {
    id: 'med_prednisolone_acetate',
    evidenceSource: 'AAO Preferred Practice Pattern — Uveitis',
    genericName: 'Prednisolone Acetate',
    brandNames: ['Pred Forte', 'Pred-Mild'],
    company: 'AbbVie / Allergan',
    concentration: '1%',
    type: 'Suspension',
    drugClass: 'Steroid',
    indication: 'التهاب القزحية الأمامي، التهابات ما بعد جراحة العيون',
    saudiPriceSR: 35,
    availability: 'متوفر بكثرة',
    alternatives: ['Dexamethasone 0.1%', 'Loteprednol (Lotemax)'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب القزحية الأمامي'],
    linkedPrescriptions: ['rx_anterior_uveitis'],
    notes: 'راقب ضغط العين مع الاستخدام المطول — رجّ جيداً قبل الاستخدام (معلق)',
  },
  {
    id: 'med_cyclopentolate',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Anterior Uveitis chapter',
    genericName: 'Cyclopentolate Hydrochloride',
    brandNames: ['Cyclogyl'],
    company: 'Alcon',
    concentration: '0.5% / 1%',
    type: 'Solution',
    drugClass: 'Cycloplegic/Mydriatic',
    indication: 'تخفيف تشنج الجسم الهدبي (uveitis)، توسيع الحدقة للفحص',
    saudiPriceSR: 24,
    availability: 'متوفر بكثرة',
    alternatives: ['Homatropine 2-5%', 'Atropine 1% (أطول مفعولاً)'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب القزحية الأمامي', 'سحجة قرنية / جسم غريب'],
    linkedPrescriptions: ['rx_anterior_uveitis', 'rx_corneal_abrasion'],
  },
  {
    id: 'med_ketorolac',
    evidenceSource: 'AAO Preferred Practice Pattern — Cataract in the Adult Eye',
    genericName: 'Ketorolac Tromethamine',
    brandNames: ['Acular', 'Acuvail'],
    company: 'Allergan',
    concentration: '0.4% / 0.5%',
    type: 'Solution',
    drugClass: 'NSAID',
    indication: 'الالتهاب والألم ما بعد جراحة الساد، الوذمة البقعية الكيسية',
    saudiPriceSR: 68,
    availability: 'متوفر بمستشفيات القطاع الخاص',
    alternatives: ['Bromfenac', 'Diclofenac'],
    imagePlaceholder: null,
    linkedDiseases: [],
    linkedPrescriptions: [],
  },
  {
    id: 'med_indomethacin_oral',
    evidenceSource: 'Wills Eye Manual, 9th Ed. — Scleritis chapter',
    genericName: 'Indomethacin (Oral)',
    brandNames: ['Indocid'],
    company: 'Multiple generics',
    concentration: '25mg / 50mg capsule',
    type: 'Tablet/Capsule',
    drugClass: 'NSAID',
    indication: 'التهاب الصلبة — خط أول جهازي',
    saudiPriceSR: 18,
    availability: 'متوفر بكثرة',
    alternatives: ['Prednisone فموي إذا فشل NSAID'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب الصلبة'],
    linkedPrescriptions: ['rx_scleritis'],
    notes: 'يُعطى مع الطعام — راقب الأعراض الهضمية',
  },
  {
    id: 'med_olopatadine',
    evidenceSource: 'AAO Preferred Practice Pattern — Conjunctivitis',
    genericName: 'Olopatadine Hydrochloride',
    brandNames: ['Patanol', 'Pataday'],
    company: 'Novartis / Alcon',
    concentration: '0.1% / 0.2%',
    type: 'Solution',
    drugClass: 'Antihistamine/Mast Cell Stabilizer',
    indication: 'التهاب الملتحمة التحسسي الموسمي والحكة المرتبطة بالحساسية',
    saudiPriceSR: 45,
    availability: 'متوفر بكثرة',
    alternatives: ['Ketotifen 0.025%', 'Alcaftadine 0.25%'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب ملتحمة تحسسي'],
    linkedPrescriptions: ['rx_allergic_conjunctivitis'],
  },
  {
    id: 'med_natamycin',
    evidenceSource: 'AAO Preferred Practice Pattern — Bacterial/Fungal Keratitis',
    genericName: 'Natamycin',
    brandNames: ['Natacyn'],
    company: 'Alcon',
    concentration: '5%',
    type: 'Suspension',
    drugClass: 'Antifungal',
    indication: 'التهاب القرنية الفطري — خط أول للفطريات الخيطية (Fusarium/Aspergillus)',
    saudiPriceSR: null,
    availability: 'شحيح / طلب خاص',
    alternatives: ['Voriconazole (compounded)', 'Amphotericin B 0.15%'],
    imagePlaceholder: null,
    linkedDiseases: [],
    linkedPrescriptions: [],
    notes: 'غالباً يحتاج طلب خاص من الصيدلية المركزية — خزّن مبرداً',
  },
  {
    id: 'med_acyclovir',
    evidenceSource: 'AAO Preferred Practice Pattern — Herpes Simplex Keratitis',
    genericName: 'Acyclovir',
    brandNames: ['Zovirax (ophthalmic/oral)'],
    company: 'GSK / Multiple generics',
    concentration: '3% ointment / 400mg tablet',
    type: 'Ointment',
    drugClass: 'Antiviral',
    indication: 'التهاب القرنية الهربسي (HSV keratitis)، الحلأ النطاقي العيني',
    saudiPriceSR: 28,
    availability: 'متوفر بكثرة',
    alternatives: ['Ganciclovir gel 0.15% (Zirgan)', 'Valacyclovir (oral)'],
    imagePlaceholder: null,
    linkedDiseases: ['التهاب ملتحمة فيروسي'],
    linkedPrescriptions: ['rx_viral_conjunctivitis'],
  },
  {
    id: 'med_proparacaine',
    evidenceSource: 'Standard ophthalmic pharmacology reference (in-clinic use only)',
    genericName: 'Proparacaine Hydrochloride',
    brandNames: ['Alcaine'],
    company: 'Alcon',
    concentration: '0.5%',
    type: 'Solution',
    drugClass: 'Anesthetic',
    indication: 'تخدير سطحي للفحص، قياس الضغط، إزالة الأجسام الغريبة',
    saudiPriceSR: 22,
    availability: 'متوفر بكثرة',
    alternatives: ['Tetracaine 0.5%', 'Benoxinate/Fluorescein combo'],
    imagePlaceholder: null,
    linkedDiseases: [],
    linkedPrescriptions: [],
    notes: '⚠️ للاستخدام السريري فقط — لا يُوصف للمريض للاستخدام المنزلي المتكرر (يعيق الشفاء القرني)',
  },
  {
    id: 'med_cmc_pf',
    evidenceSource: 'AAO Preferred Practice Pattern — Dry Eye Syndrome',
    genericName: 'Carboxymethylcellulose Sodium (Preservative-Free)',
    brandNames: ['Refresh Liquigel', 'Celluvisc'],
    company: 'AbbVie / Allergan',
    concentration: '1% / 0.5%',
    type: 'Gel',
    drugClass: 'Lubricant/Artificial Tear',
    indication: 'جفاف العين، ترطيب مستمر بعد العمليات الجراحية',
    saudiPriceSR: 58,
    availability: 'متوفر بكثرة',
    alternatives: ['Systane Ultra PF', 'Hylo-Comod'],
    imagePlaceholder: null,
    linkedDiseases: ['جفاف العين', 'التهاب ملتحمة فيروسي'],
    linkedPrescriptions: ['rx_dry_eye', 'rx_viral_conjunctivitis'],
  },
  {
    id: 'med_aflibercept',
    evidenceSource: 'AAO Preferred Practice Pattern — Age-Related Macular Degeneration',
    genericName: 'Aflibercept',
    brandNames: ['Eylea'],
    company: 'Regeneron / Bayer',
    concentration: '2mg/0.05mL (intravitreal)',
    type: 'Injection',
    drugClass: 'Anti-VEGF',
    indication: 'الضمور البقعي الرطب، الوذمة البقعية السكرية، انسداد الأوردة الشبكية',
    saudiPriceSR: null,
    availability: 'متوفر بمستشفيات القطاع الخاص',
    alternatives: ['Ranibizumab (Lucentis)', 'Bevacizumab (Avastin) — off-label'],
    imagePlaceholder: null,
    linkedDiseases: ['الضمور البقعي المرتبط بالعمر'],
    linkedPrescriptions: [],
    notes: 'حقن داخل الزجاجية — يتطلب غرفة إجراءات معقمة وبروتوكول متابعة',
  },
];

// ---------------------------------------------------------------------------
// DERIVED FILTER OPTIONS — auto-generated from the data, not hardcoded,
// so adding future entries automatically populates the Type/Class tabs.
// ---------------------------------------------------------------------------

export const MED_TYPES = [...new Set(saudiOphthoMeds.map(m => m.type))].sort();
export const MED_CLASSES = [...new Set(saudiOphthoMeds.map(m => m.drugClass))].sort();

/** Looks up a medication by id — used by the Prescription Library to render Rx lines. */
export function getMedicationById(id) {
  return saudiOphthoMeds.find(m => m.id === id) ?? null;
}
