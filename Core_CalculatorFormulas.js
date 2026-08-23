/**
 * calculators.js — Eye Assistant clinical calculation engine
 * ------------------------------------------------------------
 * Pure functions only. No React, no IndexedDB. Each function takes plain
 * numbers/strings and returns a plain result object so it can be unit
 * tested independently of the UI in EssentialCalculators.jsx.
 */

// ---------------------------------------------------------------------------
// 1. SPHERICAL EQUIVALENT
// ---------------------------------------------------------------------------

/**
 * SE = Sphere + (Cylinder / 2)
 * @param {number} sphere — diopters
 * @param {number} cylinder — diopters (signed, either convention accepted)
 */
export function sphericalEquivalent(sphere, cylinder) {
  const se = sphere + cylinder / 2;
  return { se: round2(se) };
}

// ---------------------------------------------------------------------------
// 2. VERTEX DISTANCE CONVERSION
// ---------------------------------------------------------------------------

/**
 * Converts spectacle power from one vertex distance to another.
 * F' = F / (1 - x·F), where x = (toVertexMM - fromVertexMM) / 1000 (meters)
 * @param {number} power — diopters at the original vertex distance
 * @param {number} fromVertexMM — original vertex distance, mm
 * @param {number} toVertexMM — target vertex distance, mm (e.g. 12 for contact lens plane ~0)
 */
export function vertexConversion(power, fromVertexMM, toVertexMM) {
  const x = (toVertexMM - fromVertexMM) / 1000;
  const denominator = 1 - x * power;
  if (Math.abs(denominator) < 1e-6) {
    return { power: null, error: 'قيمة غير محسوبة — القوة عالية جداً عند هذه المسافة' };
  }
  const converted = power / denominator;
  return { power: round2(converted) };
}

// ---------------------------------------------------------------------------
// 3. PRISM DIOPTER BREAKDOWN
// ---------------------------------------------------------------------------

/**
 * Resolves an oblique prism into horizontal + vertical components,
 * and separately combines two orthogonal prism values into a resultant.
 * @param {number} prismDiopters — magnitude of the oblique prism
 * @param {number} angleDegrees — axis angle (0° = horizontal/base-out direction)
 */
export function resolvePrismComponents(prismDiopters, angleDegrees) {
  const rad = (angleDegrees * Math.PI) / 180;
  return {
    horizontal: round2(prismDiopters * Math.cos(rad)),
    vertical: round2(prismDiopters * Math.sin(rad)),
  };
}

/**
 * Combines a horizontal and vertical prism into a single resultant prism + axis.
 * @param {number} horizontalPD
 * @param {number} verticalPD
 */
export function combinePrismComponents(horizontalPD, verticalPD) {
  const resultant = Math.sqrt(horizontalPD ** 2 + verticalPD ** 2);
  const angle = (Math.atan2(verticalPD, horizontalPD) * 180) / Math.PI;
  return { resultant: round2(resultant), angleDegrees: round2(angle) };
}

// ---------------------------------------------------------------------------
// 4. NEAR ADDITION (age-based estimate)
// ---------------------------------------------------------------------------

const NEAR_ADD_TABLE = [
  { minAge: 40, maxAge: 44, add: 1.0 },
  { minAge: 45, maxAge: 49, add: 1.5 },
  { minAge: 50, maxAge: 54, add: 2.0 },
  { minAge: 55, maxAge: 59, add: 2.5 },
  { minAge: 60, maxAge: 200, add: 3.0 },
];

/**
 * Rough starting-point near add by age — always trial-frame confirm.
 * @param {number} age
 */
export function estimateNearAdd(age) {
  if (age < 40) {
    return { add: 0, note: 'غير متوقع الحاجة لإضافة قراءة قبل سن 40 عادة' };
  }
  const bracket = NEAR_ADD_TABLE.find(b => age >= b.minAge && age <= b.maxAge);
  return {
    add: bracket ? bracket.add : 3.0,
    note: 'نقطة بداية تقديرية — أكّد دائماً بالإطار التجريبي (trial frame)',
  };
}

// ---------------------------------------------------------------------------
// 5. VISUAL ACUITY CONVERSION
// ---------------------------------------------------------------------------

/**
 * Converts Snellen (numerator/denominator, feet-based 20/x by default) to
 * LogMAR and decimal notation.
 * @param {number} numerator — typically 20 (feet) or 6 (meters)
 * @param {number} denominator — the tested line, e.g. 40 for 20/40
 */
export function snellenToOther(numerator, denominator) {
  if (numerator <= 0 || denominator <= 0) {
    return { logMAR: null, decimal: null, error: 'قيم غير صالحة' };
  }
  const decimal = numerator / denominator;
  const logMAR = Math.log10(denominator / numerator);
  return { decimal: round2(decimal), logMAR: round2(logMAR) };
}

/**
 * Converts LogMAR back to an equivalent Snellen fraction (20/x) and decimal.
 * @param {number} logMAR
 */
export function logMARToOther(logMAR) {
  const denominator = 20 * Math.pow(10, logMAR);
  const decimal = 20 / denominator;
  return { snellenDenominator: round1(denominator), decimal: round2(decimal) };
}

// ---------------------------------------------------------------------------
// 6. IOL FORMULA SELECTOR (simplified guidance, not a biometry calculator)
// ---------------------------------------------------------------------------

/**
 * Suggests which IOL power formula family is most appropriate given axial
 * length and history flags. This is guidance only — actual IOL power still
 * requires a dedicated biometry calculator (Barrett/Hill-RBF online tools).
 * @param {number} axialLengthMM
 * @param {{ postRefractiveSurgery?: boolean, keratoconus?: boolean, steepK?: boolean }} flags
 */
export function suggestIOLFormula(axialLengthMM, flags = {}) {
  const { postRefractiveSurgery, keratoconus, steepK } = flags;

  if (postRefractiveSurgery) {
    return {
      primary: 'Barrett True K',
      alternatives: ['ASCRS Post-Refractive Calculator', 'Haigis-L'],
      note: 'تاريخ جراحة انكسارية يجعل صيغ K القياسية غير موثوقة — استخدم صيغ معدّلة',
    };
  }
  if (keratoconus) {
    return {
      primary: 'Barrett True K (Keratoconus mode) أو Kane',
      alternatives: ['Haigis'],
      note: 'انحناء القرنية غير المنتظم يقلل دقة الصيغ التقليدية',
    };
  }

  let primary, alternatives, note;
  if (axialLengthMM < 22) {
    primary = 'Hoffer Q';
    alternatives = ['Haigis', 'Barrett Universal II'];
    note = 'عين قصيرة (Axial length < 22mm) — خطر Hyperopic surprise إن استُخدمت SRK/T';
  } else if (axialLengthMM <= 24.5) {
    primary = 'Barrett Universal II';
    alternatives = ['Holladay 1', 'SRK/T'];
    note = 'المدى الطبيعي — Barrett Universal II يُظهر أفضل دقة في أغلب الدراسات الحديثة';
  } else {
    primary = 'Barrett Universal II';
    alternatives = ['SRK/T', 'Haigis'];
    note = 'عين طويلة (Axial length > 24.5mm) — تجنب Hoffer Q، راقب خطر Myopic surprise';
  }

  if (steepK) {
    note += ' — قرنية شديدة الانحناء: تحقق من دقة قياس K وفكر بصيغة توضع (توريك) إن وجد لابؤرية';
  }

  return { primary, alternatives, note };
}

// ---------------------------------------------------------------------------
// UTIL
// ---------------------------------------------------------------------------

function round2(n) { return Math.round(n * 100) / 100; }
function round1(n) { return Math.round(n * 10) / 10; }
