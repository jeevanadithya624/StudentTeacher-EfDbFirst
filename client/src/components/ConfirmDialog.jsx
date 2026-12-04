import { useEffect } from 'react';

/** Modal confirmation. Escape or the backdrop cancels; focus starts on Cancel (the safe choice). */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="backdrop" onClick={onCancel}>
      <div className="dialog" id="confirmDialog" role="dialog" aria-modal="true" aria-labelledby="confirmTitle"
        onClick={(e) => e.stopPropagation()}>
        <h3 id="confirmTitle">{title}</h3>
        <p>{message}</p>
        <div className="dialog-actions">
          <button type="button" id="cancelDelete" className="btn btn-ghost" autoFocus onClick={onCancel}>Cancel</button>
          <button type="button" id="confirmDelete" className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
