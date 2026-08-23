/**
 * Core_RegressionTests.mjs — Clinical Reasoning Chain Regression Suite (v2)
 * --------------------------------------------------------------------
 * NOT part of the app bundle — a standalone Node script:
 *   node Core_RegressionTests.mjs
 * (run from the project root, alongside Core_EncounterEngine.js,
 *  Data_InteractiveEncounters.js, and the GoldenCases/ folder)
 *
 * v2 change: validates the ENTIRE reasoning chain per case — pattern
 * recognized, anatomical localization, disease family, top differential
 * AND its state, the top-4 candidate set, the next adaptive question, the
 * highest-yield investigation, which dangerous alternatives remain
 * genuinely active, the Confirmed-vs-Probable status, and the management
 * urgency/tier. A case that reaches the CORRECT diagnosis through an
 * incorrect reasoning path now FAILS — matching the explicit requirement
 * that a right answer via wrong reasoning is not acceptable.
 *
 * Golden cases live as individual JSON files in ./GoldenCases/ — add a new
 * one by generating it the same way these were built (run the case
 * through the real engine, manually review the captured output for
 * clinical sense, then save it as the new baseline).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  computeDifferentials, recognizePatterns, groupByFamily, groupByLocalization,
  getSafetyCheck, getConfirmationStatus, pickNextBestQuestion,
  getTriggeredInvestigations, rankInvestigationsByYield, computeQualityMetrics,
} from './Core_EncounterEngine.js';
import { CLINICAL_PATHWAYS, CLINICAL_PATTERNS, DISEASE_FAMILIES, PATHWAY_QUESTIONS } from './Data_InteractiveEncounters.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN_DIR = path.join(__dirname, 'GoldenCases');
const pathway = CLINICAL_PATHWAYS.blurredVision;
const allPathwayQuestions = Object.values(PATHWAY_QUESTIONS).flatMap(p => p.questions);

function sameSet(a, b) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort(), sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function runCase(golden) {
  const { input, confirmDiagnosisId, expected } = golden;
  const answers = { history: input.history, redFlags: input.redFlags, symptomFlags: input.symptomFlags, exam: input.exam, pattern: input.pattern, investigationsChecked: input.investigationsChecked };

  const recognized = recognizePatterns(answers, CLINICAL_PATTERNS);
  const ranked = computeDifferentials(answers, pathway.differentials, recognized.map(p => p.id));
  const active = ranked.filter(d => d.state !== 'excluded');
  const excluded = ranked.filter(d => d.state === 'excluded');
  const families = groupByFamily(ranked, DISEASE_FAMILIES.blurredVision);
  const localizations = groupByLocalization(ranked);
  const nextQ = pickNextBestQuestion(active, pathway.differentials, allPathwayQuestions, answers);
  const triggeredInv = getTriggeredInvestigations(answers, pathway.investigationRules);
  const rankedInv = rankInvestigationsByYield(triggeredInv, active, pathway.differentials);
  const safety = getSafetyCheck(confirmDiagnosisId, answers, { differentials: pathway.differentials, examSections: pathway.examSections, investigationRules: pathway.investigationRules, redFlagDefs: pathway.redFlags, rankedResults: ranked });
  const confirmedResult = ranked.find(d => d.id === confirmDiagnosisId);
  const confirmationStatus = getConfirmationStatus(confirmedResult, safety);
  const metrics = computeQualityMetrics({ recognizedPatterns: recognized, familyGroups: families, activeResults: active, excludedResults: excluded, patternAnswers: input.pattern, allPathwayQuestions, nextBestQuestion: nextQ });
  void metrics; // captured for potential future assertions; not checked field-by-field here

  const failures = [];
  const check = (label, actual, exp) => { if (JSON.stringify(actual) !== JSON.stringify(exp)) failures.push(`${label}: expected ${JSON.stringify(exp)}, got ${JSON.stringify(actual)}`); };

  check('recognizedPatternIds', recognized.map(p => p.id).sort(), [...expected.recognizedPatternIds].sort());
  check('topLocalizationCategory', localizations[0]?.category ?? null, expected.topLocalizationCategory);
  check('topFamilyId', families[0]?.familyId ?? null, expected.topFamilyId);
  check('topDifferentialId', active[0]?.id ?? null, expected.topDifferentialId);
  check('topDifferentialState', active[0]?.state ?? null, expected.topDifferentialState);
  if (!sameSet(active.slice(0, 4).map(d => d.id), expected.top4DifferentialIdSet)) {
    failures.push(`top4DifferentialIdSet: expected [${expected.top4DifferentialIdSet.join(', ')}], got [${active.slice(0, 4).map(d => d.id).join(', ')}]`);
  }
  check('nextQuestionId', nextQ?.id ?? null, expected.nextQuestionId);
  if (!sameSet(triggeredInv.map(i => i.id), expected.triggeredInvestigationIds)) {
    failures.push(`triggeredInvestigationIds: expected [${expected.triggeredInvestigationIds.join(', ')}], got [${triggeredInv.map(i => i.id).join(', ')}]`);
  }
  check('topYieldInvestigationId', rankedInv[0]?.id ?? null, expected.topYieldInvestigationId);
  if (!sameSet(safety?.dangerousAlternatives?.map(l => l.en) ?? [], expected.dangerousAlternativesActiveLabelsEn)) {
    failures.push(`dangerousAlternativesActive: expected [${expected.dangerousAlternativesActiveLabelsEn.join(', ')}], got [${(safety?.dangerousAlternatives ?? []).map(l => l.en).join(', ')}]`);
  }
  check('confirmationStatus', confirmationStatus, expected.confirmationStatus);
  check('managementUrgency', confirmedResult?.urgency ?? null, expected.managementUrgency);
  check('managementPriorityTier', confirmedResult?.priorityTier ?? null, expected.managementPriorityTier);
  check('stoppingReasonHasQuestion', !!nextQ, expected.stoppingReasonHasQuestion);

  return { id: golden.id, label: golden.label, failures };
}

export function runRegressionSuite({ silent = false } = {}) {
  const files = fs.readdirSync(GOLDEN_DIR).filter(f => f.endsWith('.json'));
  const results = files.map(f => runCase(JSON.parse(fs.readFileSync(path.join(GOLDEN_DIR, f), 'utf-8'))));

  if (!silent) {
    for (const r of results) {
      if (r.failures.length === 0) {
        console.log(`✅ PASS — ${r.label}`);
      } else {
        console.log(`❌ FAIL — ${r.label}`);
        r.failures.forEach(f => console.log(`     - ${f}`));
      }
    }
  }

  const passCount = results.filter(r => r.failures.length === 0).length;
  const failCount = results.length - passCount;
  return { total: results.length, passCount, failCount, results };
}

// Run directly (not just imported by the coverage report) when invoked as a script
if (import.meta.url === `file://${process.argv[1]}`) {
  const { total, passCount, failCount } = runRegressionSuite();
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`${passCount} passed, ${failCount} failed, out of ${total} cases`);
  if (failCount > 0) {
    console.log('⛔ REGRESSION DETECTED — do not ship this change until fixed.');
    process.exitCode = 1;
  } else {
    console.log('✅ All standard cases pass — full reasoning chain validated, not just the final diagnosis.');
  }
}
