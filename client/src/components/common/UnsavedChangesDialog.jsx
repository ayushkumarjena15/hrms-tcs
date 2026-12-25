import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { areaTitle, discardArea, saveArea, saveLabel, watchUnsavedChanges } from '../../utils/unsavedChanges';

/** Asks what to do with unsaved changes before the person goes to another page or tab, or closes a popup. */
export default function UnsavedChangesDialog({ onShowToast }) {
  const [question, setQuestion] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(
    () =>
      watchUnsavedChanges(({ areas, action }) =>
        setQuestion({
          areas,
          action,
          titles: [...new Set(areas.map(areaTitle).filter(Boolean))],
          label: areas.length === 1 ? saveLabel(areas[0]) : 'Save all',
        })
      ),
    []
  );

  useEffect(() => {
    if (!question || busy) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setQuestion(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [question, busy]);

  if (!question) return null;
  const { areas, action, titles, label } = question;

  const save = async () => {
    setBusy(true);
    let result = 'saved';
    for (const area of areas) {
      if (area.isConnected) result = await saveArea(area);
      if (result !== 'saved') break;
    }
    setBusy(false);
    setQuestion(null);
    if (result === 'saved') action();
    else if (result === 'incomplete') onShowToast('Not saved yet. Please fill in the missing details first.', 'info');
  };

  const discard = async () => {
    setBusy(true);
    for (const area of areas) await discardArea(area);
    setBusy(false);
    setQuestion(null);
    action();
  };

  return (
    <div className="modal-backdrop unsaved-backdrop">
      <div className="modal-box" role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" aria-describedby="unsaved-text">
        <h3 id="unsaved-title">Do you want to save your changes?</h3>
        <p id="unsaved-text">
          You changed something{titles.length > 0 && <> in <strong>{titles.join(', ')}</strong></>} and it is not saved yet.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={() => setQuestion(null)} disabled={busy}>
            Keep editing
          </button>
          <button type="button" className="btn-outline unsaved-discard" onClick={discard} disabled={busy}>
            Don&apos;t save
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={busy} autoFocus>
            <Save size={14} /> {busy ? 'Please wait…' : label}
          </button>
        </div>
      </div>
    </div>
  );
}
