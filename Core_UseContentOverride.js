import { useEffect, useState, useCallback } from 'react';
import { getOverride, saveOverride, clearOverride } from './Core_Database';

/**
 * Merges a static base object (from medsData.js / prescriptionsData.js /
 * EmergencyProtocols PROTOCOLS / IOP params) with any doctor-saved override
 * for that itemId, and gives back a `save` function that persists new edits.
 *
 * Usage:
 *   const { merged, isEdited, save, reset, loaded } = useContentOverride('med_latanoprost', baseMed);
 *   // merged.indication reflects the doctor's edit if one exists, else the shipped default
 *   // save({ indication: 'new text' }) persists it and resets clinical status to Draft
 *
 * @param {string} itemId
 * @param {object} baseObject
 */
export function useContentOverride(itemId, baseObject) {
  const [override, setOverrideState] = useState(null); // null = not loaded yet
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ov = await getOverride(itemId);
      if (!cancelled) { setOverrideState(ov); setLoaded(true); }
    })();
    return () => { cancelled = true; };
  }, [itemId]);

  const save = useCallback(async (fields) => {
    const merged = await saveOverride(itemId, fields);
    setOverrideState(merged);
    return merged;
  }, [itemId]);

  const reset = useCallback(async () => {
    await clearOverride(itemId);
    setOverrideState({});
  }, [itemId]);

  const isEdited = loaded && override && Object.keys(override).length > 0;

  return {
    merged: { ...baseObject, ...(override ?? {}) },
    isEdited,
    save,
    reset,
    loaded,
  };
}
