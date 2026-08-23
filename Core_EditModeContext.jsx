import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getEditMode, setEditMode as persistEditMode } from './Core_Database';

const EditModeContext = createContext({ editMode: false, toggleEditMode: () => {}, loaded: false });

export function EditModeProvider({ children }) {
  const [editMode, setEditModeState] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await getEditMode();
      if (!cancelled) { setEditModeState(stored); setLoaded(true); }
    })();
    return () => { cancelled = true; };
  }, []);

  const toggleEditMode = useCallback(async () => {
    setEditModeState(prev => {
      const next = !prev;
      persistEditMode(next); // fire-and-forget persistence
      return next;
    });
  }, []);

  return (
    <EditModeContext.Provider value={{ editMode, toggleEditMode, loaded }}>
      {children}
    </EditModeContext.Provider>
  );
}

/** @returns {{ editMode: boolean, toggleEditMode: () => void, loaded: boolean }} */
export function useEditMode() {
  return useContext(EditModeContext);
}
