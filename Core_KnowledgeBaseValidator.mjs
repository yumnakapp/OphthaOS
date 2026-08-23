/**
 * Core_KnowledgeBaseValidator.mjs — validates the Knowledge Base, not the engine
 * --------------------------------------------------------------------
 * NOT part of the app bundle — a standalone Node script:
 *   node Core_KnowledgeBaseValidator.mjs
 *
 * Validates every diagnosis in Data_InteractiveEncounters.js against TWO
 * separate tiers, reported honestly and separately rather than blended
 * into one misleading number:
 *
 *   TIER 1 — Functional completeness: the fields the reasoning engine
 *   (Documents 2, 4-10) actually reads to run correctly today — label,
 *   category classification, at least one supporting-finding source, a
 *   management template, a follow-up template, and consistent id
 *   cross-references (family membership, dangerousAlternatives pointing
 *   at real ids). A diagnosis failing Tier 1 is a real bug — the app
 *   would misbehave for that diagnosis.
 *
 *   TIER 2 — Document 11 richness: the FULL target knowledge-base schema
 *   agreed in the architecture round (epidemiology, natural history,
 *   patient education, clinical pearls, evidence profile, disease
 *   mimics as a structured field, variants, prognostic factors, referral
 *   profile, monitoring profile, resource profile, reasoning notes, gold
 *   standard test). None of this has been authored yet for ANY diagnosis
 *   — Tier 2 failing is expected right now, not a bug. It's tracked
 *   separately so "0% Tier 2" doesn't get mistaken for "the app is
 *   broken," and so future content work has a concrete checklist.
 */

import { CLINICAL_PATHWAYS, DISEASE_FAMILIES } from './Data_InteractiveEncounters.js';

const pathway = CLINICAL_PATHWAYS.blurredVision;
const allDiagnosisIds = new Set(pathway.differentials.map(d => d.id));

function validateTier1(diff) {
  const problems = [];
  if (!diff.id) problems.push('missing id');
  if (!diff.label?.ar || !diff.label?.en) problems.push('missing bilingual label');
  if (!diff.category) problems.push('missing category (common/sight-threatening/rare-important)');
  if (!diff.priorityTier) problems.push('missing priorityTier');
  if (!diff.urgency) problems.push('missing urgency');
  if (!diff.anatomicalCategory) problems.push('missing anatomicalCategory');

  const hasSupport = (diff.strongSupportingFindings?.length ?? 0) + (diff.weakSupportingFindings?.length ?? 0) + (diff.supportingFindings?.length ?? 0) > 0;
  if (!hasSupport) problems.push('no supporting findings of any kind — this diagnosis can never be suggested');

  const hasExclusionLogic = (diff.hardExclusions?.length ?? 0) > 0 || (diff.compatibleOnsets?.length ?? 0) > 0;
  if (!hasExclusionLogic) problems.push('no hardExclusions or compatibleOnsets — this diagnosis can never be ruled out by time course');

  if (!pathway.managementTemplates[diff.id]) problems.push('no managementTemplates entry');
  else {
    const mgmt = pathway.managementTemplates[diff.id];
    if (!mgmt.immediateAction?.length && !mgmt.definitiveTreatment?.length) problems.push('managementTemplates entry has no immediateAction or definitiveTreatment');
    if (!mgmt.counseling?.length) problems.push('managementTemplates entry has no patient counseling');
  }
  if (!pathway.followUpTemplates[diff.id]) problems.push('no followUpTemplates entry');

  for (const altId of diff.dangerousAlternatives ?? []) {
    if (!allDiagnosisIds.has(altId)) problems.push(`dangerousAlternatives references unknown id "${altId}"`);
  }

  const inAnyFamily = Object.values(DISEASE_FAMILIES.blurredVision).some(f => f.diseaseIds.includes(diff.id));
  if (!inAnyFamily) problems.push('not listed in any DISEASE_FAMILIES group — will never appear under a family header');

  return problems;
}

function validateTier2(diff) {
  const missingSections = [];
  const checks = {
    identity: diff.identity,
    epidemiology: diff.epidemiology,
    naturalHistory: diff.naturalHistory,
    clinicalProfile: diff.clinicalProfile,
    localizationProfile: diff.localizationProfile,
    patternProfile: diff.patternProfile,
    examinationProfile: diff.examinationProfile,
    investigationProfile: diff.investigationProfile,
    evidenceProfile: diff.evidenceProfile,
    goldStandard: diff.examinationProfile?.goldStandard,
    diseaseMimics: diff.diseaseMimics,
    diagnosticPitfalls: diff.diagnosticPitfalls,
    variants: diff.variants,
    prognosticFactors: diff.prognosticFactors,
    referralProfile: diff.referralProfile,
    patientEducation: diff.patientEducation,
    monitoringProfile: diff.monitoringProfile,
    resourceProfile: diff.resourceProfile,
    reasoningNotes: diff.reasoningNotes,
    clinicalPearls: diff.clinicalPearls,
  };
  for (const [section, value] of Object.entries(checks)) {
    if (value == null) missingSections.push(section);
  }
  return missingSections;
}

export function validateKnowledgeBase({ silent = false } = {}) {
  const tier1Results = pathway.differentials.map(d => ({ id: d.id, label: d.label, problems: validateTier1(d) }));
  const tier2Results = pathway.differentials.map(d => ({ id: d.id, label: d.label, missingSections: validateTier2(d) }));

  const tier1Valid = tier1Results.filter(r => r.problems.length === 0);
  const tier1Invalid = tier1Results.filter(r => r.problems.length > 0);
  const tier2FullyRich = tier2Results.filter(r => r.missingSections.length === 0);

  if (!silent) {
    console.log(`=== TIER 1 — Functional completeness (${pathway.differentials.length} diagnoses) ===`);
    if (tier1Invalid.length === 0) {
      console.log('✅ All diagnoses are functionally complete — the engine has what it needs for every one.');
    } else {
      for (const r of tier1Invalid) {
        console.log(`❌ ${r.id} (${r.label.en})`);
        r.problems.forEach(p => console.log(`     - ${p}`));
      }
    }
    console.log(`\n=== TIER 2 — Document 11 knowledge richness (${pathway.differentials.length} diagnoses) ===`);
    console.log(`${tier2FullyRich.length} of ${pathway.differentials.length} have the FULL Document 11 schema populated.`);
    if (tier2FullyRich.length < pathway.differentials.length) {
      const sampleMissing = tier2Results[0]?.missingSections ?? [];
      console.log(`(Expected right now — this content hasn't been authored yet. Typical missing sections per diagnosis: ${sampleMissing.slice(0, 6).join(', ')}${sampleMissing.length > 6 ? ', …' : ''})`);
    }
  }

  return {
    diagnosisCount: pathway.differentials.length,
    tier1ValidCount: tier1Valid.length,
    tier1InvalidCount: tier1Invalid.length,
    tier1Results,
    tier2FullyRichCount: tier2FullyRich.length,
    tier2Results,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = validateKnowledgeBase();
  console.log(`\n${'─'.repeat(50)}`);
  if (result.tier1InvalidCount > 0) {
    console.log(`⛔ ${result.tier1InvalidCount} diagnosis(es) fail Tier 1 (functional) validation — fix before shipping.`);
    process.exitCode = 1;
  } else {
    console.log(`✅ Tier 1: ${result.tier1ValidCount}/${result.diagnosisCount} functionally complete.`);
  }
  console.log(`ℹ️  Tier 2: ${result.tier2FullyRichCount}/${result.diagnosisCount} have full Document 11 richness (content work, not a defect).`);
}
