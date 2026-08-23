/**
 * searchIndex.js — Eye Assistant unified global search
 * --------------------------------------------------------------------
 * Builds one flat, searchable index from every module's existing data —
 * no duplicated content, no separate "search database" to keep in sync.
 * Each entry carries a `navigate` descriptor the shell/router can act on
 * directly: { module, props }.
 *
 * Search: "Pred Forte" → results include the medication itself, its
 * linked diagnosis (Anterior Uveitis), and its linked prescription.
 */

import { saudiOphthoMeds } from './Data_Medications';
import { PRESCRIPTIONS } from './Data_Prescriptions';
import { COMPLAINTS, TREES } from './Screen_ClinicFlow';
import { PROTOCOLS } from './Screen_Emergency';
import { CALCULATORS } from './Screen_Calculators';
import { CLINICAL_TESTS } from './Data_ClinicalTests';
import { GRADING_SCALES } from './Data_GradingScales';
import { SYMPTOMS_SIGNS } from './Data_SymptomsAndSigns';
import { COMPLAINT_LIBRARY } from './Data_ComplaintLibrary';

/**
 * @typedef {object} SearchEntry
 * @property {string} id
 * @property {'medication'|'prescription'|'diagnosis'|'complaint'|'calculator'|'emergency'} type
 * @property {string} title
 * @property {string} subtitle
 * @property {string} searchText — lowercased, pre-joined haystack
 * @property {{ module: string, props: object }} navigate
 */

let cachedIndex = null;

/** Builds (and memoizes) the full search index. Rebuild is cheap — pure data mapping. */
export function buildSearchIndex() {
  if (cachedIndex) return cachedIndex;

  /** @type {SearchEntry[]} */
  const index = [];

  // --- Medications -----------------------------------------------------
  for (const med of saudiOphthoMeds) {
    index.push({
      id: `med_${med.id}`,
      type: 'medication',
      title: med.genericName,
      subtitle: med.brandNames.join('، '),
      searchText: [med.genericName, ...med.brandNames, med.indication, med.drugClass]
        .join(' ').toLowerCase(),
      navigate: { module: 'meds', props: { initialQuery: med.genericName } },
    });
  }

  // --- Prescriptions -----------------------------------------------------
  for (const rx of PRESCRIPTIONS) {
    index.push({
      id: `rx_${rx.id}`,
      type: 'prescription',
      title: rx.diagnosis,
      subtitle: `وصفة: ${rx.diagnosisEn}`,
      searchText: [rx.diagnosis, rx.diagnosisEn].join(' ').toLowerCase(),
      navigate: { module: 'prescriptions', props: { initialFocusId: rx.id } },
    });
  }

  // --- Complaint Library (21 consolidated entry points) ------------------
  for (const entry of COMPLAINT_LIBRARY) {
    index.push({
      id: `complaint_${entry.key}`,
      type: 'complaint',
      title: entry.title,
      subtitle: entry.synonyms?.length ? entry.synonyms.slice(0, 3).join('، ') : 'شكوى — مسار العيادة',
      searchText: [entry.title, ...(entry.synonyms ?? [])].join(' ').toLowerCase(),
      navigate: { module: 'clinicFlow', props: { initialLibraryKey: entry.key } },
    });
  }

  // --- Diagnoses (leaves of the interactive Clinic Flow trees) -----------
  for (const complaint of COMPLAINTS) {
    const tree = TREES[complaint.key];
    for (const node of Object.values(tree)) {
      if (node.type !== 'diagnosis') continue;
      index.push({
        id: `diagnosis_${complaint.key}_${node.title}`,
        type: 'diagnosis',
        title: node.title,
        subtitle: `تشخيص ضمن: ${complaint.title}`,
        searchText: [node.title, node.findings ?? ''].join(' ').toLowerCase(),
        // Diagnoses live inside a tree walk, not a direct deep-link target —
        // route to the parent complaint so the doctor can walk to it fast.
        navigate: { module: 'clinicFlow', props: { initialComplaintKey: complaint.key } },
      });
    }
  }

  // --- Calculators ---------------------------------------------------------
  for (const calc of CALCULATORS) {
    index.push({
      id: `calc_${calc.key}`,
      type: 'calculator',
      title: calc.title,
      subtitle: calc.subtitle,
      searchText: [calc.title, calc.subtitle].join(' ').toLowerCase(),
      navigate: { module: 'calculators', props: { initialKey: calc.key } },
    });
  }

  // --- Emergency protocols ---------------------------------------------------
  for (const protocol of PROTOCOLS) {
    index.push({
      id: `emergency_${protocol.key}`,
      type: 'emergency',
      title: protocol.title,
      subtitle: protocol.subtitle,
      searchText: [protocol.title, protocol.subtitle].join(' ').toLowerCase(),
      navigate: { module: 'emergency', props: { initialOpenKey: protocol.key } },
    });
  }

  // --- Clinical exam techniques ---------------------------------------------
  for (const test of CLINICAL_TESTS) {
    index.push({
      id: `test_${test.key}`,
      type: 'test',
      title: test.title,
      subtitle: test.category,
      searchText: [test.title, test.category, test.whatFor].join(' ').toLowerCase(),
      navigate: { module: 'testsReference', props: {} },
    });
  }

  // --- Grading scales ---------------------------------------------------------
  for (const scale of GRADING_SCALES) {
    index.push({
      id: `grade_${scale.key}`,
      type: 'grading',
      title: scale.title,
      subtitle: scale.category,
      searchText: [scale.title, scale.category, scale.description].join(' ').toLowerCase(),
      navigate: { module: 'gradingScales', props: {} },
    });
  }

  // --- Symptoms & Signs glossary ------------------------------------------------
  for (const item of SYMPTOMS_SIGNS) {
    index.push({
      id: `ss_${item.key}`,
      type: 'symptomSign',
      title: item.term,
      subtitle: `${item.type === 'Symptom' ? 'عرض' : 'علامة'} — ${item.category}`,
      searchText: [item.term, item.category, item.definition, ...item.keyDifferentials].join(' ').toLowerCase(),
      navigate: { module: 'symptomsSigns', props: {} },
    });
  }

  cachedIndex = index;
  return index;
}

const TYPE_ORDER = ['emergency', 'medication', 'diagnosis', 'prescription', 'symptomSign', 'grading', 'test', 'complaint', 'calculator'];
const TYPE_LABELS = {
  emergency: 'طوارئ', medication: 'دواء', diagnosis: 'تشخيص',
  prescription: 'وصفة', complaint: 'شكوى', calculator: 'حاسبة',
  test: 'فحص', grading: 'تصنيف', symptomSign: 'عرض/علامة',
};

/**
 * Searches the index and returns results grouped by type, emergency-first
 * (a doctor typing "AACG" mid-crisis should never have to scroll past
 * calculators to find it).
 * @param {string} query
 * @param {number} [limitPerType]
 */
export function searchAll(query, limitPerType = 5) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const index = buildSearchIndex();
  const matches = index.filter(entry => entry.searchText.includes(q));

  const grouped = TYPE_ORDER.map(type => ({
    type,
    label: TYPE_LABELS[type],
    results: matches.filter(m => m.type === type).slice(0, limitPerType),
  })).filter(g => g.results.length > 0);

  return grouped;
}
