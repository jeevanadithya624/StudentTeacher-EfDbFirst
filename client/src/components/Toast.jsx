import { useEffect } from 'react';

/** Small auto-dismissing notification. Errors use role="alert", successes role="status". */
export default function Toast({ toast, onClose, duration = 4000 }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`toast ${isError ? 'toast-error' : 'toast-ok'}`} role={isError ? 'alert' : 'status'} id="toast">
      <span>{toast.message}</span>
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={onClose}>×</button>
    </div>
  );
}
