/**
 * db.js — Eye Assistant shared IndexedDB layer
 * ---------------------------------------------
 * Single source of truth for local, offline-first, zero-server storage.
 * Every module (Meds Atlas, Target IOP Engine, Emergency Protocols, Clinic
 * Flow, Calculators) reads/writes through this file — no module should open
 * its own IDB connection.
 *
 * Design notes:
 * - No PHI beyond what the clinician chooses to type into free-text notes.
 *   Patient identifiers are intentionally NOT modeled as a field — use a
 *   clinician-defined short label (e.g. initials + MRN last 4) if needed,
 *   since this is a personal device tool, not a hospital EMR.
 * - All writes are versioned by `updatedAt` for simple conflict-free local use.
 * - Kept dependency-free (raw IDB) to match the "zero server dependency"
 *   philosophy — no Dexie/idb-keyval wrapper needed at this scale.
 */

const DB_NAME = 'eye_assistant_db';
const DB_VERSION = 4; // v4: added mediaAssets store (medication photos)

/** @typedef {'encounters'|'iopCalculations'|'recentItems'|'savedRx'|'settings'|'clinicalNotes'|'favorites'|'contentOverrides'|'contentStatus'|'mediaAssets'} StoreName */

const STORE_CONFIG = {
  // One row per clinic encounter — the spine that other records can link to
  encounters: {
    keyPath: 'id',
    indexes: [
      { name: 'byCreatedAt', keyPath: 'createdAt' },
      { name: 'byPatientLabel', keyPath: 'patientLabel' },
      { name: 'byComplaint', keyPath: 'complaint' },
    ],
  },
  // Saved Target IOP Engine results, optionally linked to an encounter
  iopCalculations: {
    keyPath: 'id',
    indexes: [
      { name: 'byEncounterId', keyPath: 'encounterId' },
      { name: 'byCreatedAt', keyPath: 'createdAt' },
    ],
  },
  // "Recently used" tracking shown on the home screen — capped ring buffer
  recentItems: {
    keyPath: 'id',
    indexes: [
      { name: 'byUsedAt', keyPath: 'usedAt' },
      { name: 'byModule', keyPath: 'module' },
    ],
  },
  // Prescription templates saved from the Clinic Flow Assistant
  savedRx: {
    keyPath: 'id',
    indexes: [
      { name: 'byCreatedAt', keyPath: 'createdAt' },
      { name: 'byDiagnosis', keyPath: 'diagnosis' },
    ],
  },
  // Single-row key/value store for app-level prefs (theme, language, etc.)
  settings: {
    keyPath: 'key',
    indexes: [],
  },
  // Doctor's personal free-text notes attached to a Prescription Library
  // template or a Medication Atlas entry — "Clinical Pearls"
  clinicalNotes: {
    keyPath: 'id',
    indexes: [
      { name: 'byRef', keyPath: 'refId' },
      { name: 'byRefType', keyPath: 'refType' },
    ],
  },
  // Starred items across any module, for a fast "Favorites" shortcut list
  favorites: {
    keyPath: 'id',
    indexes: [
      { name: 'byItemType', keyPath: 'itemType' },
      { name: 'byRefId', keyPath: 'refId' },
    ],
  },
  // Doctor-authored edits to any reference content item (medication field,
  // prescription line, emergency protocol step, IOP engine parameter).
  // Reference data in medsData.js / prescriptionsData.js / etc. is the base
  // layer; this store holds partial field overrides merged on top at render
  // time, keyed by a stable itemId (e.g. 'med_latanoprost', 'rx_anterior_uveitis').
  contentOverrides: {
    keyPath: 'itemId',
    indexes: [],
  },
  // Clinical validation status per content item — Draft / Reviewed / Verified.
  // Absence of a row means "draft" (the safe default). Editing an item's
  // contentOverrides MUST reset its status row back to 'draft'.
  contentStatus: {
    keyPath: 'itemId',
    indexes: [
      { name: 'byStatus', keyPath: 'status' },
    ],
  },
  // Doctor-uploaded photos (e.g. medication bottle/box images) for visual
  // recognition. Deliberately separate from contentOverrides/contentStatus —
  // a photo doesn't change whether the clinical content has been reviewed,
  // so uploading one must NOT reset an item's Draft/Reviewed/Verified status.
  mediaAssets: {
    keyPath: 'itemId',
    indexes: [],
  },
};

let dbPromise = null;

/** Opens (or returns the cached open connection to) the Eye Assistant database. */
export function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      for (const [storeName, config] of Object.entries(STORE_CONFIG)) {
        if (db.objectStoreNames.contains(storeName)) continue;
        const store = db.createObjectStore(storeName, { keyPath: config.keyPath });
        for (const idx of config.indexes) {
          store.createIndex(idx.name, idx.keyPath, { unique: false });
        }
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });

  return dbPromise;
}

/**
 * Generic promise wrapper around an IDBRequest.
 * @template T
 * @param {IDBRequest<T>} request
 * @returns {Promise<T>}
 */
function wrap(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Generates a collision-resistant local id without any external dependency.
 * Sufficient for a single-device offline tool (not distributed-system safe).
 */
export function generateId() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

// ---------------------------------------------------------------------------
// GENERIC CRUD — used internally and exposed for module-specific stores
// ---------------------------------------------------------------------------

/**
 * @param {StoreName} storeName
 * @param {object} record — must NOT include id if you want one auto-generated
 */
export async function put(storeName, record) {
  const db = await openDB();
  const config = STORE_CONFIG[storeName];
  const now = new Date().toISOString();

  const withMeta = {
    ...record,
    [config.keyPath]: record[config.keyPath] ?? generateId(),
    updatedAt: now,
    createdAt: record.createdAt ?? now,
  };

  const tx = db.transaction(storeName, 'readwrite');
  await wrap(tx.objectStore(storeName).put(withMeta));
  return withMeta;
}

/** @param {StoreName} storeName */
export async function getById(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return wrap(tx.objectStore(storeName).get(id));
}

/** @param {StoreName} storeName */
export async function getAll(storeName) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  return wrap(tx.objectStore(storeName).getAll());
}

/** @param {StoreName} storeName */
export async function remove(storeName, id) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readwrite');
  await wrap(tx.objectStore(storeName).delete(id));
}

/**
 * Query a store by a named index, most-recent-first.
 * @param {StoreName} storeName
 * @param {string} indexName
 * @param {IDBValidKey} value
 */
export async function getByIndex(storeName, indexName, value) {
  const db = await openDB();
  const tx = db.transaction(storeName, 'readonly');
  const index = tx.objectStore(storeName).index(indexName);
  const results = await wrap(index.getAll(value));
  return results.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

// ---------------------------------------------------------------------------
// MODULE-SPECIFIC HELPERS
// ---------------------------------------------------------------------------

/**
 * Records a "recently used" entry and trims the ring buffer to the last 20
 * per module so the home screen list stays fast and relevant.
 * @param {string} module — e.g. 'targetIOP' | 'emergencyProtocols' | 'meds'
 * @param {string} title — display label shown on the home screen
 * @param {string} refId — id of the underlying record, if any, for deep-link
 */
export async function trackRecentItem(module, title, refId = null) {
  const db = await openDB();

  await put('recentItems', {
    module,
    title,
    refId,
    usedAt: new Date().toISOString(),
  });

  // Trim: keep only the 20 most recent entries for this module
  const all = await getByIndex('recentItems', 'byModule', module);
  const stale = all.slice(20);
  if (stale.length) {
    const tx = db.transaction('recentItems', 'readwrite');
    const store = tx.objectStore('recentItems');
    for (const item of stale) store.delete(item.id);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

/** Returns the N most recent items across all modules, for the home screen feed. */
export async function getRecentItems(limit = 5) {
  const all = await getAll('recentItems');
  return all
    .sort((a, b) => (b.usedAt ?? '').localeCompare(a.usedAt ?? ''))
    .slice(0, limit);
}

/**
 * Saves a Target IOP Engine result, optionally attached to an encounter.
 * @param {object} calc — output of calculateTargetIOP() plus its inputs
 * @param {string|null} encounterId
 */
export async function saveIOPCalculation(calc, encounterId = null) {
  const saved = await put('iopCalculations', { ...calc, encounterId });
  await trackRecentItem('targetIOP', `IOP مستهدف: ${calc.targetLow}-${calc.targetHigh} mmHg`, saved.id);
  return saved;
}

/** Creates a new encounter shell that other module records can attach to. */
export async function createEncounter({ patientLabel, complaint }) {
  return put('encounters', { patientLabel, complaint });
}

/**
 * Saves a full interactive encounter report (Complaint → History → Red
 * Flags → Exam → computed Differentials → confirmed diagnosis → Treatment
 * → Counseling) as generated by InteractiveEncounterForm.jsx.
 * @param {object} report — { complaintTitle, history, redFlags, exam, differentials, confirmedDiagnosis, treatment, counseling, investigationsChecked, reportText }
 */
export async function saveEncounterReport(report) {
  const saved = await put('encounters', { ...report, kind: 'interactiveEncounter' });
  await trackRecentItem('clinicFlow', `تقرير: ${report.complaintTitle}`, saved.id);
  return saved;
}

/** @returns {Promise<object[]>} all saved interactive encounter reports, most recent first */
export async function getRecentEncounters(limit = 20) {
  const all = await getAll('encounters');
  return all
    .filter(e => e.kind === 'interactiveEncounter')
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, limit);
}

/**
 * Saves a Clinic Flow Assistant outcome (complaint → diagnosis → management)
 * as a reusable Rx/management record.
 */
export async function saveRxRecord({ complaint, diagnosis, management, referral, encounterId = null }) {
  return put('savedRx', { complaint, diagnosis, management, referral, encounterId });
}

/** @returns {Promise<object|undefined>} a single settings value by key */
export async function getSetting(key, fallback = undefined) {
  const row = await getById('settings', key);
  return row?.value ?? fallback;
}

export async function setSetting(key, value) {
  return put('settings', { key, value });
}

// ---------------------------------------------------------------------------
// CLINICAL NOTES ("Clinical Pearls") — free-text notes on a prescription or
// medication entry. One note per (refType, refId) — saving again overwrites.
// ---------------------------------------------------------------------------

function noteId(refType, refId) {
  return `note_${refType}_${refId}`;
}

/**
 * @param {'prescription'|'medication'} refType
 * @param {string} refId
 * @param {string} text
 */
export async function saveClinicalNote(refType, refId, text) {
  return put('clinicalNotes', { id: noteId(refType, refId), refType, refId, text });
}

/** @returns {Promise<string>} the saved note text, or '' if none exists */
export async function getClinicalNote(refType, refId) {
  const row = await getById('clinicalNotes', noteId(refType, refId));
  return row?.text ?? '';
}

// ---------------------------------------------------------------------------
// FAVORITES — quick-access star toggle usable from any module
// ---------------------------------------------------------------------------

function favoriteId(itemType, refId) {
  return `fav_${itemType}_${refId}`;
}

/** @param {'medication'|'prescription'|'calculator'|'emergency'|'complaint'} itemType */
export async function isFavorite(itemType, refId) {
  const row = await getById('favorites', favoriteId(itemType, refId));
  return Boolean(row);
}

/** Toggles a favorite on/off; returns the new state (true = now favorited). */
export async function toggleFavorite(itemType, refId, title) {
  const id = favoriteId(itemType, refId);
  const existing = await getById('favorites', id);
  if (existing) {
    await remove('favorites', id);
    return false;
  }
  await put('favorites', { id, itemType, refId, title });
  return true;
}

/** @param {string} [itemType] — omit to get favorites across all types */
export async function getFavorites(itemType) {
  const all = await getAll('favorites');
  return itemType ? all.filter(f => f.itemType === itemType) : all;
}

// ---------------------------------------------------------------------------
// BACKUP SYSTEM — export/import the entire local database as portable JSON.
// This is mandatory before real clinical data accumulates: the device must
// never be the only copy.
// ---------------------------------------------------------------------------

const BACKUP_FORMAT_VERSION = 1;

/**
 * Exports every store's contents as a single JSON-serializable object.
 * Does NOT include static reference data (medsData.js, prescriptionsData.js,
 * clinicFlow trees) — only user-generated/local records, since reference
 * data ships with the app itself and is re-populated on every install.
 */
export async function exportDatabase() {
  const storeNames = Object.keys(STORE_CONFIG);
  const stores = {};
  for (const name of storeNames) {
    stores[name] = await getAll(name);
  }
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    appDbVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    stores,
  };
}

/**
 * Triggers a browser download of the current database as a .json file.
 * Pure DOM API — no dependency needed.
 */
export async function downloadDatabaseBackup() {
  const data = await exportDatabase();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = data.exportedAt.slice(0, 10);
  a.href = url;
  a.download = `eye-assistant-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Restores records from a previously exported backup object.
 * @param {object} backup — the parsed JSON from exportDatabase()
 * @param {{ wipeFirst?: boolean }} options — wipeFirst clears each store
 *   before restoring (a true "restore"); default false merges/overwrites
 *   by id (safer — won't delete anything created since the backup).
 */
export async function importDatabase(backup, { wipeFirst = false } = {}) {
  if (!backup || typeof backup !== 'object' || !backup.stores) {
    throw new Error('ملف النسخة الاحتياطية غير صالح');
  }

  const db = await openDB();
  const results = { restored: {}, skippedUnknownStores: [] };

  for (const [storeName, records] of Object.entries(backup.stores)) {
    if (!STORE_CONFIG[storeName]) {
      results.skippedUnknownStores.push(storeName);
      continue;
    }
    if (wipeFirst) {
      const clearTx = db.transaction(storeName, 'readwrite');
      await wrap(clearTx.objectStore(storeName).clear());
    }
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const record of records) store.put(record);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    results.restored[storeName] = records.length;
  }

  return results;
}

/**
 * Reads a File (from an <input type="file"> onChange event) and imports it.
 * @param {File} file
 * @param {{ wipeFirst?: boolean }} options
 */
export async function importDatabaseFromFile(file, options) {
  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error('تعذّرت قراءة الملف — تأكد أنه ملف نسخة احتياطية صالح (.json)', { cause: e });
  }
  return importDatabase(parsed, options);
}

// ---------------------------------------------------------------------------
// CONTENT OVERRIDES — doctor edits to reference content (meds/Rx/emergency
// steps/IOP parameters), merged on top of the static base data at render time.
// ---------------------------------------------------------------------------

/**
 * Fetches the override (partial field object) for a content item.
 * @param {string} itemId — stable id, e.g. 'med_latanoprost', 'rx_anterior_uveitis', 'iop-engine'
 * @returns {Promise<object>} the override fields, or {} if none exist
 */
export async function getOverride(itemId) {
  const row = await getById('contentOverrides', itemId);
  return row?.fields ?? {};
}

/**
 * Merges a base object with its stored override and returns the combined result.
 * Does not mutate the base object.
 */
export async function mergeWithOverride(itemId, baseObject) {
  const override = await getOverride(itemId);
  return { ...baseObject, ...override };
}

/**
 * Saves an edit to a content item. This ALWAYS resets the item's clinical
 * validation status back to 'draft' — edited content cannot stay marked
 * Reviewed/Verified without a human re-checking it.
 * @param {string} itemId
 * @param {object} fields — partial fields to merge into the override
 */
export async function saveOverride(itemId, fields) {
  const existing = await getOverride(itemId);
  const merged = { ...existing, ...fields };
  await put('contentOverrides', { itemId, fields: merged });
  await setContentStatus(itemId, 'draft');
  return merged;
}

/** Clears a single item's override, reverting it to the shipped default. Also clears its status. */
export async function clearOverride(itemId) {
  await remove('contentOverrides', itemId);
  await remove('contentStatus', itemId);
}

/** Clears ALL content overrides and statuses — full revert to shipped defaults. */
export async function clearAllOverrides() {
  const db = await openDB();
  for (const storeName of ['contentOverrides', 'contentStatus']) {
    const tx = db.transaction(storeName, 'readwrite');
    await wrap(tx.objectStore(storeName).clear());
  }
}

// ---------------------------------------------------------------------------
// CLINICAL VALIDATION STATUS — Draft / Reviewed / Verified w/ guideline.
// Every piece of medical content defaults to 'draft' until a clinician
// explicitly marks it otherwise. This is a safety default, not cosmetic.
// ---------------------------------------------------------------------------

/** @typedef {'draft'|'reviewed'|'verified'} ClinicalStatus */

/** @returns {Promise<ClinicalStatus>} defaults to 'draft' if no row exists */
export async function getContentStatus(itemId) {
  const row = await getById('contentStatus', itemId);
  return row?.status ?? 'draft';
}

/** @param {ClinicalStatus} status */
export async function setContentStatus(itemId, status) {
  return put('contentStatus', { itemId, status });
}

/**
 * Returns a map of itemId -> status for every item that has an explicit
 * status row. Items absent from this map should be treated as 'draft' by
 * the caller (e.g. for aggregate stats on the home screen).
 * @returns {Promise<Record<string, ClinicalStatus>>}
 */
export async function getAllContentStatuses() {
  const all = await getAll('contentStatus');
  return Object.fromEntries(all.map(row => [row.itemId, row.status]));
}

// ---------------------------------------------------------------------------
// EDIT MODE — a single app-wide toggle, persisted like any other setting.
// ---------------------------------------------------------------------------

export async function getEditMode() {
  return getSetting('editMode', false);
}

export async function setEditMode(enabled) {
  return setSetting('editMode', enabled);
}

// ---------------------------------------------------------------------------
// MEDIA ASSETS — doctor-uploaded photos (e.g. medication bottle/box images).
// Stored as data URLs (base64) directly in IndexedDB — fine at this scale
// (a few dozen small compressed photos), no object storage needed.
// ---------------------------------------------------------------------------

/**
 * @param {string} itemId — e.g. a medication id like 'med_latanoprost'
 * @param {string} dataUrl — result of FileReader.readAsDataURL() on the photo
 */
export async function saveMediaAsset(itemId, dataUrl) {
  return put('mediaAssets', { itemId, dataUrl });
}

/** @returns {Promise<string|null>} the stored data URL, or null if none exists */
export async function getMediaAsset(itemId) {
  const row = await getById('mediaAssets', itemId);
  return row?.dataUrl ?? null;
}

export async function deleteMediaAsset(itemId) {
  await remove('mediaAssets', itemId);
}

// ---------------------------------------------------------------------------
// USAGE EXAMPLE (remove once wired into real modules)
// ---------------------------------------------------------------------------
//
// import { saveIOPCalculation, getRecentItems, createEncounter } from './Core_Database';
//
// const encounter = await createEncounter({ patientLabel: 'MRN 4821', complaint: 'جلوكوما متابعة' });
// const result = calculateTargetIOP({ ...inputs });
// await saveIOPCalculation({ ...result, ...inputs }, encounter.id);
// const recents = await getRecentItems(5); // feed the home screen "Recently Used" list
