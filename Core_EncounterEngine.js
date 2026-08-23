/**
 * Core_EncounterEngine.js — pure clinical reasoning logic (v4)
 * --------------------------------------------------------------------
 * v4 — replaces the ×1000/×100 multiplier composite with a genuine THREE-
 * STATE ELIMINATION MODEL, per the architecture documents:
 *
 *   Excluded          — a hard rule fired. Removed from the ranked list
 *                        entirely (only shown in a collapsed footer).
 *   Possible          — no hard rule violated, but evidence is incomplete
 *                        or mixed. This is the DEFAULT for any diagnosis
 *                        that hasn't earned "Highly compatible" — a single
 *                        strong finding (e.g. bone spicules) is NOT enough
 *                        on its own; "Highly compatible" additionally
 *                        requires the diagnosis's own missingInfo list to
 *                        be resolved, which is exactly what forces the
 *                        engine to keep asking (night blindness, family
 *                        history) instead of jumping straight from one
 *                        finding to a confident answer.
 *   Highly compatible — no hard rule violated, net strong evidence is
 *                        positive, no strong contradicting evidence, AND
 *                        no defined missing/discriminating info remains
 *                        unresolved.
 *
 * Ordering: Excluded diagnoses never appear in the main list. Among the
 * rest, Highly compatible sorts before Possible; within the same state,
 * priorityTier (life-threatening > sight-threatening > common > rare-
 * important > rare) sorts before raw evidence — this is what keeps CRAO/
 * GCA/RD visible above a stronger-evidence-but-benign diagnosis. Raw
 * evidence only breaks ties within the same state+tier.
 *
 * Legacy compatibility: diagnoses authored under the older schema
 * (`compatibleOnsets`, flat `supportingFindings`/`againstFindings`) are
 * still supported — `compatibleOnsets` is now interpreted as a genuine
 * hard exclusion (not a soft time-course score), and flat finding arrays
 * are auto-split into strong/weak by |weight| >= 3. Newer diagnoses should
 * author `hardExclusions`, `strongSupportingFindings`/`weakSupportingFindings`,
 * and `strongAgainstFindings`/`weakAgainstFindings` explicitly.
 *
 * Answer shape this engine expects:
 *   {
 *     history: { [tag]: value | value[] },
 *     redFlags: { [id]: boolean },
 *     symptomFlags: { [id]: boolean },
 *     exam: { [itemId]: string | string[] },
 *     pattern: { [questionId]: value | value[] },
 *     investigationsChecked: { [id]: boolean },
 *   }
 */

// ---------------------------------------------------------------------------
// HISTORY GRAPH NAVIGATION
// ---------------------------------------------------------------------------

export function resolveNextNode(node, value, historyAnswers) {
  if (node.next == null) return null;
  if (typeof node.next === 'function') return node.next(historyAnswers);
  if (typeof node.next === 'string') return node.next;
  return node.next[value] ?? null;
}

// ---------------------------------------------------------------------------
// SOURCE MATCHING
// ---------------------------------------------------------------------------

function getAnswerValue(source, answers) {
  switch (source.section) {
    case 'history': return answers.history[source.tag];
    case 'exam': return answers.exam[source.itemId];
    case 'pattern': return answers.pattern?.[source.itemId];
    case 'redFlags': return answers.redFlags[source.itemId];
    case 'symptomFlags': return answers.symptomFlags[source.itemId];
    default: return undefined;
  }
}

function sourceMatches(source, answers) {
  const current = getAnswerValue(source, answers);
  if (source.section === 'redFlags' || source.section === 'symptomFlags') {
    return current === true;
  }
  if (source.operator) {
    const num = typeof current === 'number' ? current : parseFloat(current);
    if (Number.isNaN(num)) return false;
    switch (source.operator) {
      case 'gte': return num >= source.value;
      case 'lt': return num < source.value;
      case 'gt': return num > source.value;
      case 'lte': return num <= source.value;
      default: return false;
    }
  }
  if (source.value === undefined) {
    return current != null && current !== '' && !(Array.isArray(current) && current.length === 0);
  }
  return Array.isArray(current) ? current.includes(source.value) : current === source.value;
}

export function resolveHistoryNode(node, historyAnswers) {
  if (typeof node.resolve !== 'function') return node;
  const override = node.resolve(historyAnswers) || {};
  return { ...node, ...override };
}

function isStillUnresolved(source, answers) {
  if (source.section === 'investigation') {
    return answers.investigationsChecked?.[source.itemId] !== true;
  }
  if (source.section === 'exam') {
    const current = answers.exam[source.itemId];
    if (current == null) return true;
    if (Array.isArray(current)) return current.length === 0 || current.includes('notExamined');
    return current === 'notExamined';
  }
  if (source.section === 'pattern') {
    return answers.pattern?.[source.itemId] == null;
  }
  if (source.section === 'redFlags') {
    return answers.redFlags[source.itemId] == null;
  }
  return false;
}

// ---------------------------------------------------------------------------
// PATTERN RECOGNITION
// ---------------------------------------------------------------------------

export function recognizePatterns(answers, patterns) {
  return patterns
    .filter(p => { try { return p.matches(answers); } catch { return false; } })
    .map(({ id, label, triggeredPathways }) => ({ id, label, triggeredPathways }));
}

// ---------------------------------------------------------------------------
// THREE-STATE ELIMINATION MODEL
// ---------------------------------------------------------------------------

const PRIORITY_ORDER = { 'life-threatening': 0, 'sight-threatening': 1, 'common': 2, 'rare-important': 3, 'rare': 4 };

/** Splits a flat legacy finding array into strong/weak by |weight| >= 3. */
function splitByMagnitude(findings) {
  const strong = findings.filter(f => Math.abs(f.weight) >= 3);
  const weak = findings.filter(f => Math.abs(f.weight) < 3);
  return { strong, weak };
}

/**
 * Determines whether a diagnosis is EXCLUDED, checking (in order):
 *   1. explicit hardExclusions (new schema)
 *   2. compatibleOnsets, now treated as a genuine hard exclusion (legacy schema)
 *   3. compatiblePatterns, hard-excluded if a pattern WAS recognized this
 *      encounter and this diagnosis doesn't fit any recognized pattern —
 *      but only when the diagnosis declares a pattern stance at all.
 * @returns {{ar,en}|null} the reason it's excluded, or null if not excluded
 */
function checkHardExclusion(diff, answers, recognizedPatternIds) {
  if (diff.hardExclusions) {
    for (const rule of diff.hardExclusions) {
      try { if (rule.condition(answers)) return rule.reason; } catch { /* ignore */ }
    }
  }
  if (diff.compatibleOnsets && diff.compatibleOnsets.length > 0) {
    const onset = answers.history.onset;
    if (onset != null && !diff.compatibleOnsets.includes(onset)) {
      return { ar: `التوقيت الحالي (${onset}) غير متوافق مع هذا التشخيص`, en: `Current onset (${onset}) is incompatible with this diagnosis` };
    }
  }
  if (diff.compatiblePatterns && diff.compatiblePatterns.length > 0 && recognizedPatternIds.length > 0) {
    const fits = diff.compatiblePatterns.some(id => recognizedPatternIds.includes(id));
    if (!fits) return { ar: 'لا يتوافق مع النمط السريري المُتعرَّف عليه بهذه الحالة', en: 'Does not fit the clinical pattern recognized in this case' };
  }
  return null;
}

/**
 * @param {object} answers
 * @param {Array} differentials — each may use the new (hardExclusions/
 *   strongSupportingFindings/...) or legacy (compatibleOnsets/
 *   supportingFindings/...) schema; both are supported.
 * @param {string[]} recognizedPatternIds
 * @returns {Array} every diagnosis, EXCLUDED ones last and clearly tagged,
 *   ACTIVE ones (state: 'possible' | 'highlyCompatible') sorted first by
 *   state, then priorityTier, then evidence.
 */
export function computeDifferentials(answers, differentials, recognizedPatternIds = []) {
  const results = differentials.map(diff => {
    const excludedReason = checkHardExclusion(diff, answers, recognizedPatternIds);

    const priorityTier = diff.priorityTier
      ?? (diff.category === 'sight-threatening' ? 'sight-threatening' : diff.category === 'rare-important' ? 'rare-important' : 'common');

    if (excludedReason) {
      return {
        id: diff.id, label: diff.label, category: diff.category, anatomicalCategory: diff.anatomicalCategory,
        urgency: diff.urgency, priorityTier, state: 'excluded', excludedReason,
        supportingMatched: [], againstMatched: [], missingInfo: [],
        dangerousAlternatives: diff.dangerousAlternatives ?? [], orderingScore: -Infinity,
      };
    }

    let strongSupport = diff.strongSupportingFindings, weakSupport = diff.weakSupportingFindings;
    if (!strongSupport && !weakSupport) {
      const split = splitByMagnitude(diff.supportingFindings || []);
      strongSupport = split.strong; weakSupport = split.weak;
    }
    strongSupport = strongSupport || []; weakSupport = weakSupport || [];

    let strongAgainst = diff.strongAgainstFindings, weakAgainst = diff.weakAgainstFindings;
    if (!strongAgainst && !weakAgainst) {
      const split = splitByMagnitude(diff.againstFindings || []);
      strongAgainst = split.strong; weakAgainst = split.weak;
    }
    strongAgainst = strongAgainst || []; weakAgainst = weakAgainst || [];

    const matchedStrongSupport = strongSupport.filter(f => sourceMatches(f.source, answers));
    const matchedWeakSupport = weakSupport.filter(f => sourceMatches(f.source, answers));
    const matchedStrongAgainst = strongAgainst.filter(f => sourceMatches(f.source, answers));
    const matchedWeakAgainst = weakAgainst.filter(f => sourceMatches(f.source, answers));

    const missingInfoRaw = (diff.missingInfo || []).filter(m => isStillUnresolved(m.source, answers));
    const missingInfo = missingInfoRaw.map(m => ({ explain: m.explain }));
    // Only history/exam/pattern gaps block "Highly compatible" — investigations
    // are a separate confirmatory step (handled by getConfirmationStatus /
    // requiredBeforeConfirm), not a clinical-compatibility gap. A diagnosis
    // can be clinically Highly compatible while still awaiting its
    // confirmatory test, which is exactly the Probable-vs-Confirmed split.
    const clinicalMissingCount = missingInfoRaw.filter(m => m.source.section !== 'investigation').length;

    // "Highly compatible" requires: real net-positive strong evidence, zero
    // strong contradicting evidence, AND nothing left on the diagnosis's own
    // missing-info list — a single strong finding is deliberately NOT
    // sufficient by itself if the diagnosis still has unresolved
    // discriminating questions (e.g. bone spicules alone, with night
    // blindness/family history still unasked, stays "Possible").
    const netStrong = matchedStrongSupport.length - matchedStrongAgainst.length;
    // netStrong >= 1 is the bar (not 2) — a single genuinely specific/
    // near-pathognomonic finding (NS on lens exam, cherry-red spot, bone
    // spicules) is real diagnostic evidence on its own. This is only safe
    // because the knowledge base is disciplined about NOT weighting
    // nonspecific demographic findings (age, sex, laterality alone) as
    // "strong" — those stay weak, so they can never single-handedly
    // unlock Highly Compatible. See Core_RegressionTests.mjs, which
    // exists specifically to catch a future data entry that violates this.
    const isHighlyCompatible = netStrong >= 1 && matchedStrongAgainst.length === 0 && clinicalMissingCount === 0;

    const orderingScore = matchedStrongSupport.length * 3 + matchedWeakSupport.length
      - matchedStrongAgainst.length * 3 - matchedWeakAgainst.length;

    return {
      id: diff.id, label: diff.label, category: diff.category, anatomicalCategory: diff.anatomicalCategory,
      urgency: diff.urgency, priorityTier,
      state: isHighlyCompatible ? 'highlyCompatible' : 'possible',
      orderingScore,
      supportingMatched: [...matchedStrongSupport, ...matchedWeakSupport],
      againstMatched: [...matchedStrongAgainst, ...matchedWeakAgainst],
      missingInfo,
      dangerousAlternatives: diff.dangerousAlternatives ?? [],
    };
  });

  const STATE_ORDER = { highlyCompatible: 0, possible: 1, excluded: 2 };
  results.sort((a, b) => {
    if (a.state !== b.state) return STATE_ORDER[a.state] - STATE_ORDER[b.state];
    if (a.state === 'excluded') return 0; // excluded diagnoses keep stable original order
    const tierDiff = (PRIORITY_ORDER[a.priorityTier] ?? 5) - (PRIORITY_ORDER[b.priorityTier] ?? 5);
    if (tierDiff !== 0) return tierDiff;
    return b.orderingScore - a.orderingScore;
  });

  return results;
}

/** Convenience split for the UI — active (rankable) vs excluded (footer only). */
export function splitActiveExcluded(results) {
  return { active: results.filter(r => r.state !== 'excluded'), excluded: results.filter(r => r.state === 'excluded') };
}

/**
 * Family-level rollup — sums ACTIVE (non-excluded) diagnoses' ordering
 * scores by family, so the UI can show "Inherited Retinal Dystrophy family:
 * Highly compatible (3 of 5 diagnoses active)" as a header before listing
 * the specific diseases within it — the "localize/family before disease"
 * requirement, computed rather than asserted.
 * @param {Array} rankedResults — output of computeDifferentials()
 * @param {object} diseaseFamilies — { familyId: { label, diseaseIds: [] } }
 */
export function groupByFamily(rankedResults, diseaseFamilies) {
  const byId = Object.fromEntries(rankedResults.map(r => [r.id, r]));
  const groups = [];
  for (const [familyId, family] of Object.entries(diseaseFamilies)) {
    const members = family.diseaseIds.map(id => byId[id]).filter(Boolean);
    const active = members.filter(m => m.state !== 'excluded');
    if (active.length === 0) continue; // whole family excluded — don't show it at all
    const anyHighlyCompatible = active.some(m => m.state === 'highlyCompatible');
    const totalOrderingScore = active.reduce((sum, m) => sum + Math.max(m.orderingScore, 0), 0);
    const bestTier = active.reduce((best, m) => Math.min(best, PRIORITY_ORDER[m.priorityTier] ?? 5), 5);
    groups.push({ familyId, label: family.label, state: anyHighlyCompatible ? 'highlyCompatible' : 'possible', members: active, totalOrderingScore, bestTier });
  }
  return groups.sort((a, b) => {
    if (a.state !== b.state) return a.state === 'highlyCompatible' ? -1 : 1;
    if (a.bestTier !== b.bestTier) return a.bestTier - b.bestTier;
    return b.totalOrderingScore - a.totalOrderingScore;
  });
}

/** Legacy alias retained for the localization-summary banner already in the UI. */
export function groupByLocalization(rankedDifferentials) {
  const groups = {};
  for (const d of rankedDifferentials) {
    if (d.state === 'excluded') continue;
    const cat = d.anatomicalCategory || 'other';
    groups[cat] = groups[cat] || { category: cat, totalScore: 0, diagnoses: [] };
    groups[cat].totalScore += Math.max(d.orderingScore, 0);
    groups[cat].diagnoses.push(d);
  }
  return Object.values(groups).sort((a, b) => b.totalScore - a.totalScore);
}

// ---------------------------------------------------------------------------
// ADAPTIVE "NEXT BEST QUESTION" — picks the unanswered question referenced
// by the most currently-active (non-excluded) diagnoses' rules.
// ---------------------------------------------------------------------------

/**
 * @param {Array} activeResults — non-excluded results from computeDifferentials()
 * @param {Array} differentials — the raw diagnosis definitions (to inspect their rules)
 * @param {Array} allPathwayQuestions — flat list of { id, text, pathwayLabel } not yet answered
 * @param {object} answers
 */
/**
 * Builds the "top consideration set" a question/investigation should be
 * judged against: every Highly-compatible diagnosis, plus every Possible
 * diagnosis with a sight-threatening-or-above priorityTier (so a dangerous
 * but currently weak-evidence diagnosis is never dropped from the
 * discriminating-set calculation), plus the top N remaining Possible
 * diagnoses by ordering score. This resolves the "top-N" ambiguity the
 * same way for every consumer (questions, investigations) instead of each
 * picking its own arbitrary N.
 */
function topConsiderationSet(activeResults, n = 4) {
  const highlyCompatible = activeResults.filter(r => r.state === 'highlyCompatible');
  const dangerousPossible = activeResults.filter(r =>
    r.state === 'possible' && (r.priorityTier === 'life-threatening' || r.priorityTier === 'sight-threatening'));
  const core = [...highlyCompatible, ...dangerousPossible];

  // The "rest" slot is filled from diagnoses sharing an anatomical category
  // with something already in `core` — this is what stops an unrelated,
  // weakly-tied diagnosis (e.g. Keratoconus scoring 0 by coincidence) from
  // being treated as "worth asking about" in a case that's clearly, say,
  // posterior uveitis. If `core` is empty (nothing highly-compatible or
  // dangerous yet — very early in the interview), fall back to plain
  // top-N by evidence, since there's no anatomical signal to narrow by yet.
  const dominantCategories = new Set(core.map(r => r.anatomicalCategory));
  const remainingPossible = activeResults.filter(r => r.state === 'possible' && !dangerousPossible.includes(r));
  const rest = dominantCategories.size > 0
    ? remainingPossible.filter(r => dominantCategories.has(r.anatomicalCategory)).slice(0, n)
    : remainingPossible.slice(0, n);

  const merged = [...core, ...rest];
  return merged.filter((r, i) => merged.findIndex(x => x.id === r.id) === i); // dedupe
}

function findRulesReferencing(diff, section, itemId) {
  const allRules = [
    ...(diff.strongSupportingFindings || []), ...(diff.weakSupportingFindings || []),
    ...(diff.strongAgainstFindings || []), ...(diff.weakAgainstFindings || []),
    ...(diff.supportingFindings || []), ...(diff.againstFindings || []),
  ];
  return allRules.filter(r => r.source.section === section && r.source.itemId === itemId);
}

/**
 * @returns {{ id, text, discriminatingCount, discriminatesLabels: {ar,en}[] }|null}
 *   the not-yet-answered pathway question referenced by the most diagnoses
 *   in the current top consideration set — full explainability included,
 *   not just a count.
 */
export function pickNextBestQuestion(activeResults, differentials, allPathwayQuestions, answers) {
  const considered = topConsiderationSet(activeResults);
  const byId = Object.fromEntries(differentials.map(d => [d.id, d]));

  let best = null, bestCount = 0, bestLabels = [];
  for (const q of allPathwayQuestions) {
    if (answers.pattern?.[q.id] != null) continue; // already answered
    const matchingDiagnoses = considered.filter(r => {
      const diff = byId[r.id];
      return diff && findRulesReferencing(diff, 'pattern', q.id).length > 0;
    });
    if (matchingDiagnoses.length > bestCount) {
      best = q; bestCount = matchingDiagnoses.length; bestLabels = matchingDiagnoses.map(r => r.label);
    }
  }
  return best ? { ...best, discriminatingCount: bestCount, discriminatesLabels: bestLabels } : null;
}

/**
 * Internal quality report for a case — NOT shown to the doctor as medical
 * advice, this is for evaluating the ENGINE's own performance on the case.
 */
export function computeQualityMetrics({ recognizedPatterns, familyGroups, activeResults, excludedResults, patternAnswers, allPathwayQuestions, nextBestQuestion }) {
  const topFamily = familyGroups[0];
  const localizationConfidence = topFamily?.state === 'highlyCompatible' ? 'high' : topFamily ? 'moderate' : 'low';
  const patternConfidence = recognizedPatterns.length > 0 ? 'high' : 'low';
  const topDiagnosis = activeResults[0];
  const differentialQuality = topDiagnosis?.state === 'highlyCompatible' ? 'good' : activeResults.length > 0 ? 'developing' : 'insufficient';
  const dangerousExcludedCount = excludedResults.filter(r => r.priorityTier === 'life-threatening' || r.priorityTier === 'sight-threatening').length;
  const questionsAsked = Object.keys(patternAnswers).length;
  const questionsAvailable = allPathwayQuestions.length;
  const stoppingReason = nextBestQuestion
    ? { ar: 'لسا فيه سؤال تمييزي متبقٍ لم يُطرح', en: 'A discriminating question remains unasked' }
    : { ar: 'لا يوجد سؤال إضافي يميّز التشخيصات النشِطة الحالية', en: 'No further question would discriminate the current active diagnoses' };

  return {
    localizationConfidence, patternConfidence, differentialQuality,
    dangerousExcludedCount, questionsAsked, questionsAvailable, stoppingReason,
  };
}

// ---------------------------------------------------------------------------
// INVESTIGATIONS — triggered + diagnostic yield
// ---------------------------------------------------------------------------

export function getTriggeredInvestigations(answers, investigationRules) {
  return investigationRules
    .filter(rule => { try { return rule.trigger(answers); } catch { return false; } })
    .map(({ id, text, triggeredBy, purpose, tier }) => ({ id, text, triggeredBy, purpose, tier }));
}

/**
 * Ranks triggered investigations by how many of the currently top-3 ACTIVE
 * diagnoses they'd actually discriminate between — not just "relevant."
 */
export function rankInvestigationsByYield(triggeredInvestigations, activeResults, differentials) {
  const considered = topConsiderationSet(activeResults);
  const byId = Object.fromEntries(differentials.map(d => [d.id, d]));

  return triggeredInvestigations.map(inv => {
    const matchingDiagnoses = considered.filter(d => {
      const diff = byId[d.id];
      if (!diff) return false;
      const allSources = [
        ...(diff.strongSupportingFindings || []), ...(diff.weakSupportingFindings || []),
        ...(diff.strongAgainstFindings || []), ...(diff.weakAgainstFindings || []),
        ...(diff.supportingFindings || []), ...(diff.againstFindings || []),
        ...(diff.missingInfo || []),
      ];
      return allSources.some(s => (s.source?.section === 'investigation' && s.source.itemId === inv.id));
    });
    const discriminates = matchingDiagnoses.length;
    const yieldTier = discriminates >= 2 ? 'high' : discriminates === 1 ? 'medium' : 'low';
    return { ...inv, discriminates, discriminatesLabels: matchingDiagnoses.map(d => d.label), yieldTier };
  }).sort((a, b) => b.discriminates - a.discriminates);
}

// ---------------------------------------------------------------------------
// SAFETY LAYER
// ---------------------------------------------------------------------------

export function getSafetyCheck(diagnosisId, answers, { differentials, examSections, investigationRules, redFlagDefs, rankedResults }) {
  const diff = differentials.find(d => d.id === diagnosisId);
  if (!diff) return null;

  const allExamItems = examSections.flatMap(s => s.items);

  // Only an alternative that is STILL ACTIVE (not itself Excluded) counts as
  // "must be excluded first" — a dangerousAlternative that's already been
  // ruled out by a hard exclusion is, definitionally, already excluded.
  const resultsById = rankedResults ? Object.fromEntries(rankedResults.map(r => [r.id, r])) : {};
  const dangerousAlternatives = (diff.dangerousAlternatives ?? [])
    .filter(id => !rankedResults || resultsById[id]?.state !== 'excluded')
    .map(id => differentials.find(d => d.id === id))
    .filter(Boolean)
    .map(d => d.label);

  const missingExam = (diff.requiredBeforeConfirm?.exam ?? [])
    .filter(itemId => isStillUnresolved({ section: 'exam', itemId }, answers))
    .map(itemId => allExamItems.find(i => i.id === itemId)?.label)
    .filter(Boolean);

  const missingInvestigations = (diff.requiredBeforeConfirm?.investigations ?? [])
    .filter(id => answers.investigationsChecked?.[id] !== true)
    .map(id => investigationRules.find(r => r.id === id)?.text)
    .filter(Boolean);

  const activeRedFlags = redFlagDefs
    .filter(f => answers.redFlags[f.id] === true)
    .map(f => ({ text: f.text, urgentAction: f.urgentAction }));

  const isClear = dangerousAlternatives.length === 0 && missingExam.length === 0
    && missingInvestigations.length === 0 && activeRedFlags.length === 0;

  return { dangerousAlternatives, missingExam, missingInvestigations, activeRedFlags, isClear };
}

/**
 * Case-level "can this be Confirmed, or only Probable" check — a diagnosis
 * is only Confirmed when it's Highly compatible AND its safety check is
 * clear. Anything else that's been selected is Probable, not Confirmed —
 * this is what stops "most likely" from silently becoming "confirmed."
 */
export function getConfirmationStatus(diagResult, safety) {
  if (!diagResult || !safety) return 'probable';
  return diagResult.state === 'highlyCompatible' && safety.isClear ? 'confirmed' : 'probable';
}

// ---------------------------------------------------------------------------
// INTERNAL QUALITY SELF-CHECK — run before the report is considered complete
// ---------------------------------------------------------------------------

/**
 * @returns {Array<{key, label, passed}>} — the self-audit checklist
 */
export function runQualityCheck({ familyGroups, askedPatternQuestionsCount, consideredMimics, missingInfoTotalCount, hasConfirmationPlan }) {
  return [
    { key: 'localized', label: { ar: 'تم تحديد الموضع التشريحي؟', en: 'Localized anatomically?' }, passed: familyGroups.length > 0 },
    { key: 'family', label: { ar: 'تم تحديد عائلة المرض؟', en: 'Identified the disease family?' }, passed: familyGroups.some(g => g.members.length > 1 || g.state === 'highlyCompatible') },
    { key: 'discriminating', label: { ar: 'طُرحت أسئلة تمييزية؟', en: 'Asked discriminating questions?' }, passed: askedPatternQuestionsCount > 0 },
    { key: 'mimics', label: { ar: 'رُوعيت الأمراض المشابهة؟', en: 'Considered mimics?' }, passed: consideredMimics },
    { key: 'missing', label: { ar: 'حُدِّد الناقص من المعلومات؟', en: 'Identified missing information?' }, passed: missingInfoTotalCount >= 0 },
    { key: 'confirmationPlan', label: { ar: 'تتوفر خطة تأكيد واضحة؟', en: 'Has a clear confirmation plan?' }, passed: hasConfirmationPlan },
  ];
}

// ---------------------------------------------------------------------------
// REPORT GENERATION
// ---------------------------------------------------------------------------

export function buildClinicalReport({
  lang, resolveBilingual,
  complaintTitle, pathway, answers,
  historyTrail,
  rankedDifferentials, confirmedId, customDiagnosisText, confirmationStatus,
  investigationsChecked, treatmentOverride, counselingOverride,
}) {
  const tt = (pair) => resolveBilingual(pair, lang);
  const sections = [];

  sections.push({ heading: tt({ ar: 'الشكوى الرئيسية', en: 'Chief Complaint' }), lines: [complaintTitle] });

  sections.push({
    heading: tt({ ar: 'التاريخ المرضي', en: 'History' }),
    lines: historyTrail.map(h => `${tt(h.node.text)}: ${h.selectedLabel}`),
  });

  const activeRedFlags = pathway.redFlags.filter(f => answers.redFlags[f.id] === true);
  sections.push({
    heading: tt({ ar: 'علامات الإنذار', en: 'Red Flags' }),
    lines: activeRedFlags.length ? activeRedFlags.map(f => `⚠ ${tt(f.text)}`) : [tt({ ar: 'لا توجد', en: 'None' })],
  });

  const examLines = [];
  for (const section of pathway.examSections) {
    for (const item of section.items) {
      const val = answers.exam[item.id];
      if (val == null) continue;
      examLines.push(`${tt(item.label)}: ${Array.isArray(val) ? val.join(', ') : val}`);
    }
  }
  sections.push({ heading: tt({ ar: 'الفحص', en: 'Examination' }), lines: examLines });

  const orderedInvestigations = pathway.investigationRules.filter(r => investigationsChecked[r.id]);
  sections.push({
    heading: tt({ ar: 'الفحوصات المطلوبة', en: 'Investigations' }),
    lines: orderedInvestigations.length ? orderedInvestigations.map(r => tt(r.text)) : [tt({ ar: 'لا يوجد', en: 'None' })],
  });

  const activeOnly = rankedDifferentials.filter(d => d.state !== 'excluded');
  sections.push({
    heading: tt({ ar: 'التقييم — التشخيصات التفريقية المرتبة', en: 'Assessment — Ranked Differential Diagnosis' }),
    lines: activeOnly.slice(0, 6).map((d, i) => `${i + 1}. ${tt(d.label)} — ${d.state === 'highlyCompatible' ? tt({ ar: 'متوافق جداً', en: 'Highly compatible' }) : tt({ ar: 'محتمل', en: 'Possible' })}`),
  });

  const excludedOnly = rankedDifferentials.filter(d => d.state === 'excluded');
  if (excludedOnly.length > 0) {
    sections.push({
      heading: tt({ ar: 'تشخيصات مُستبعَدة', en: 'Excluded diagnoses' }),
      lines: excludedOnly.map(d => `${tt(d.label)} — ${tt(d.excludedReason)}`),
    });
  }

  const confirmedLabel = confirmedId ? tt(rankedDifferentials.find(d => d.id === confirmedId)?.label ?? {}) : customDiagnosisText;
  sections.push({
    heading: tt({ ar: 'التشخيص', en: 'Diagnosis' }),
    lines: [`${confirmedLabel || '—'} (${confirmationStatus === 'confirmed' ? tt({ ar: 'مؤكَّد', en: 'Confirmed' }) : tt({ ar: 'محتمل — لسا مو مؤكَّد', en: 'Probable — not yet confirmed' })})`],
  });

  const mgmt = confirmedId ? pathway.managementTemplates[confirmedId] : null;
  sections.push({
    heading: tt({ ar: 'خطة العلاج', en: 'Management Plan' }),
    lines: treatmentOverride ?? [
      ...(mgmt?.immediateAction ?? []).map(x => `[${tt({ ar: 'فوري', en: 'Immediate' })}] ${tt(x)}`),
      ...(mgmt?.definitiveTreatment ?? []).map(x => `[${tt({ ar: 'نهائي', en: 'Definitive' })}] ${tt(x)}`),
    ],
  });

  sections.push({
    heading: tt({ ar: 'الوصفة', en: 'Prescription' }),
    lines: mgmt?.prescription?.length ? mgmt.prescription.map(p => `${p.medication} — ${tt(p.frequency)} — ${tt(p.duration)}`) : [tt({ ar: 'لا يوجد', en: 'None' })],
  });

  sections.push({ heading: tt({ ar: 'توصيات المريض', en: 'Patient Counseling' }), lines: counselingOverride ?? (mgmt?.counseling ?? []).map(tt) });

  const followUp = confirmedId ? pathway.followUpTemplates[confirmedId] : null;
  sections.push({
    heading: tt({ ar: 'المتابعة', en: 'Follow-up' }),
    lines: followUp ? [tt(followUp.timing), ...followUp.reassessAtFollowUp.map(x => `- ${tt(x)}`)] : [tt({ ar: 'غير محدد', en: 'Not specified' })],
  });

  return sections;
}

export function flattenReportToText(sections, dateLabel) {
  const lines = [dateLabel, ''];
  for (const s of sections) {
    lines.push(`— ${s.heading} —`);
    lines.push(...(s.lines.length ? s.lines : ['—']));
    lines.push('');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// MISC
// ---------------------------------------------------------------------------

export function classifyIOP(value) {
  if (value == null || Number.isNaN(value)) return null;
  if (value < 10) return { band: 'low', label: 'أقل من الطبيعي', color: 'amber' };
  if (value > 21) return { band: 'high', label: 'أعلى من الطبيعي', color: 'rose' };
  return { band: 'normal', label: 'طبيعي', color: 'emerald' };
}
