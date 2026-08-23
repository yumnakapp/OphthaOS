import { saudiOphthoMeds } from './Data_Medications';
import { PRESCRIPTIONS } from './Data_Prescriptions';
import { PROTOCOLS } from './Screen_Emergency';
import { CALCULATORS } from './Screen_Calculators';
import { CLINICAL_TESTS } from './Data_ClinicalTests';
import { GRADING_SCALES } from './Data_GradingScales';
import { SYMPTOMS_SIGNS } from './Data_SymptomsAndSigns';
import { COMPLAINT_LIBRARY } from './Data_ComplaintLibrary';

/**
 * Returns every content itemId that carries a clinical validation status —
 * used to compute aggregate Draft/Reviewed/Verified counts on the home
 * screen. An id absent from db.js's contentStatus store is implicitly
 * 'draft', so this registry is what lets us count those correctly instead
 * of only counting items someone has explicitly touched.
 */
export function getAllContentItemIds() {
  const ids = [];
  for (const med of saudiOphthoMeds) ids.push(med.id);
  for (const rx of PRESCRIPTIONS) ids.push(rx.id);
  for (const protocol of PROTOCOLS) ids.push(`em_${protocol.key}`);
  for (const calc of CALCULATORS) ids.push(`calc_${calc.key}`);
  for (const test of CLINICAL_TESTS) ids.push(`test_${test.key}`);
  for (const scale of GRADING_SCALES) ids.push(`grade_${scale.key}`);
  for (const item of SYMPTOMS_SIGNS) ids.push(`ss_${item.key}`);
  for (const entry of COMPLAINT_LIBRARY) ids.push(`complaint_${entry.key}`);
  ids.push('iop-engine');
  return ids;
}

/**
 * Full metadata for every content item (id, type, human-readable title, and
 * a navigate descriptor) — powers the tappable Content Review screen reached
 * from the home screen's Draft/Reviewed/Verified stat cards.
 */
export function getAllContentItemsWithMeta() {
  const items = [];
  for (const med of saudiOphthoMeds) {
    items.push({ id: med.id, type: 'medication', title: med.genericName, navigate: { module: 'meds', props: { initialQuery: med.genericName } } });
  }
  for (const rx of PRESCRIPTIONS) {
    items.push({ id: rx.id, type: 'prescription', title: rx.diagnosis, navigate: { module: 'prescriptions', props: { initialFocusId: rx.id } } });
  }
  for (const protocol of PROTOCOLS) {
    items.push({ id: `em_${protocol.key}`, type: 'emergency', title: protocol.title, navigate: { module: 'emergency', props: { initialOpenKey: protocol.key } } });
  }
  for (const calc of CALCULATORS) {
    items.push({ id: `calc_${calc.key}`, type: 'calculator', title: calc.title, navigate: { module: 'calculators', props: { initialKey: calc.key } } });
  }
  for (const test of CLINICAL_TESTS) {
    items.push({ id: `test_${test.key}`, type: 'test', title: test.title, navigate: { module: 'testsReference', props: {} } });
  }
  for (const scale of GRADING_SCALES) {
    items.push({ id: `grade_${scale.key}`, type: 'grading', title: scale.title, navigate: { module: 'gradingScales', props: {} } });
  }
  for (const item of SYMPTOMS_SIGNS) {
    items.push({ id: `ss_${item.key}`, type: 'symptomSign', title: item.term, navigate: { module: 'symptomsSigns', props: {} } });
  }
  for (const entry of COMPLAINT_LIBRARY) {
    items.push({ id: `complaint_${entry.key}`, type: 'complaint', title: entry.title, navigate: { module: 'clinicFlow', props: { initialLibraryKey: entry.key } } });
  }
  items.push({ id: 'iop-engine', type: 'calculator', title: 'محرك ضغط العين المستهدف', navigate: { module: 'targetIOP', props: {} } });
  return items;
}

/**
 * Given the map returned by db.js's getAllContentStatuses(), computes
 * counts across every known item (defaulting missing ones to 'draft').
 */
export function computeStatusCounts(statusMap) {
  const ids = getAllContentItemIds();
  const counts = { draft: 0, reviewed: 0, verified: 0 };
  for (const id of ids) {
    const status = statusMap[id] ?? 'draft';
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return counts;
}
