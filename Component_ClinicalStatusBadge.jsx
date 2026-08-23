import React, { useEffect, useState } from 'react';
import { getContentStatus, setContentStatus } from './Core_Database';

const OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'verified', label: 'Verified w/ guideline' },
];

const STYLES = {
  draft: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  reviewed: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  verified: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
};

/**
 * Clinical validation status widget. Mounts against a stable itemId (e.g.
 * 'med_latanoprost', 'rx_anterior_uveitis', 'em_aacg', 'iop-engine',
 * 'calc_se') and persists its state via db.js — shared across every module
 * so status isn't reinvented per component.
 *
 * @param {{ itemId: string, source: string, edited?: boolean, compact?: boolean }} props
 * - source: the evidence citation shown under the pills (required — no
 *   medical content should render this widget without one).
 * - edited: pass true when the item currently has an unreviewed local edit,
 *   to show the "edited locally" tag above the pills.
 */
export default function ClinicalStatusBadge({ itemId, source, edited = false }) {
  const [status, setStatus] = useState('draft');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = await getContentStatus(itemId);
      if (!cancelled) { setStatus(s); setLoaded(true); }
    })();
    return () => { cancelled = true; };
  }, [itemId]);

  const handleSelect = async (value) => {
    setStatus(value); // optimistic
    await setContentStatus(itemId, value);
  };

  return (
    <div className="mt-3 pt-3 border-t border-dashed border-slate-800">
      {edited && (
        <p className="text-[10px] font-mono text-violet-400 bg-violet-500/10 border border-violet-500/30 inline-flex items-center gap-1 px-2 py-0.5 rounded-md mb-2">
          ✎ edited locally — status reset to Draft
        </p>
      )}
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => handleSelect(opt.value)}
            disabled={!loaded}
            className={`font-mono text-[10.5px] font-semibold px-2.5 py-1 rounded-md border transition
              ${status === opt.value ? STYLES[opt.value] : 'bg-slate-800 border-slate-700 text-slate-500'}`}
          >
            {status === opt.value ? '☑' : '☐'} {opt.label}
          </button>
        ))}
      </div>
      <p className="text-[10.5px] font-mono text-slate-500">
        Source: <span className="text-slate-300 font-semibold">{source}</span>
      </p>
    </div>
  );
}
