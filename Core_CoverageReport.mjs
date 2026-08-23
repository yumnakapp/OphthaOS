/**
 * Core_CoverageReport.mjs — combined Knowledge Base + Regression summary
 * --------------------------------------------------------------------
 * NOT part of the app bundle — a standalone Node script:
 *   node Core_CoverageReport.mjs
 *
 * Runs the Knowledge Base Validator and the Regression Suite together and
 * prints the combined summary. This is the single command to run before
 * considering the Blurred Vision pathway "stable" and before starting
 * work on any other chief complaint.
 */

import { validateKnowledgeBase } from './Core_KnowledgeBaseValidator.mjs';
import { runRegressionSuite } from './Core_RegressionTests.mjs';

const kb = validateKnowledgeBase({ silent: true });
const regression = runRegressionSuite({ silent: true });

const coveragePct = Math.round((regression.passCount / regression.total) * 100);

console.log('═'.repeat(52));
console.log('  OphthaOS — Blurred Vision Pathway Coverage Report');
console.log('═'.repeat(52));

console.log('\nKnowledge Base (Tier 1 — functional completeness)');
console.log(`  ${kb.diagnosisCount} diseases`);
console.log(`  ${kb.tier1ValidCount} valid`);
console.log(`  ${kb.tier1InvalidCount} incomplete`);
if (kb.tier1InvalidCount > 0) {
  kb.tier1Results.filter(r => r.problems.length > 0).forEach(r => {
    console.log(`    ⚠ ${r.id}: ${r.problems.join('; ')}`);
  });
}

console.log('\nKnowledge Base (Tier 2 — Document 11 full richness)');
console.log(`  ${kb.tier2FullyRichCount} of ${kb.diagnosisCount} fully populated`);
console.log(`  ⚠ This is content authoring work, tracked separately — not a blocking defect.`);

console.log('\nRegression Suite (full clinical reasoning chain per case)');
console.log(`  ${regression.total} golden cases`);
console.log(`  ${regression.passCount} passed`);
console.log(`  ${regression.failCount} failed`);
if (regression.failCount > 0) {
  regression.results.filter(r => r.failures.length > 0).forEach(r => {
    console.log(`    ⚠ ${r.label}: ${r.failures.length} failure(s)`);
  });
}

console.log('\nCoverage');
console.log(`  ${coveragePct}% of golden cases passing`);

console.log('\n' + '─'.repeat(52));
const blocking = kb.tier1InvalidCount > 0 || regression.failCount > 0;
if (blocking) {
  console.log('⛔ NOT STABLE — Tier 1 or regression failures exist. Do not expand to new complaints yet.');
  process.exitCode = 1;
} else {
  console.log('✅ STABLE for current scope — Tier 1 clean, all regression cases pass.');
  console.log('   (Tier 2 knowledge richness remains a separate, tracked content backlog.)');
}
