import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { ApiError, call, fmtSize, uploadFile, type FileRef } from './api';

/** Status / error message announced to screen readers. */
export function Notice({ kind = 'info', children }: { kind?: 'info' | 'error' | 'success'; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className={`lx-notice lx-notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <p className="lx-loading" role="status">{label}</p>;
}

/** Labelled form field. `as` chooses input, textarea or select. */
export function Field({
  label, hint, as = 'input', children, ...rest
}: {
  label: string; hint?: string; as?: 'input' | 'textarea' | 'select'; children?: ReactNode;
} & Record<string, unknown>) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const props = { id, 'aria-describedby': hintId, className: 'lx-input', ...rest };
  return (
    <div className="lx-field">
      <label htmlFor={id}>{label}</label>
      {as === 'textarea' ? <textarea rows={5} {...props} /> : as === 'select' ? <select {...props}>{children}</select> : <input {...props} />}
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

/** Plain text written by users, shown with its line breaks and never as HTML. */
export function Prose({ text }: { text: string }) {
  if (!text) return null;
  return <div className="lx-prose">{text}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="lx-empty">{children}</p>;
}

/** Scrollable table area that keyboard users can focus and scroll (WCAG 2.1.1). */
export function ScrollRegion({ label, children }: { label: string; children: ReactNode }) {
  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
  return <div className="lx-table-wrap" tabIndex={0} role="region" aria-label={label}>{children}</div>;
}

/** Runs an API action and keeps loading / error / data state. `reload` repeats it. */
// eslint-disable-next-line react-refresh/only-export-components
export function useApi<T>(action: string, data: Record<string, unknown>, enabled = true) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({ data: null, error: '', loading: enabled });
  const key = JSON.stringify(data);
  const load = useCallback(() => {
    if (!enabled) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    call<T>(action, JSON.parse(key) as Record<string, unknown>)
      .then((d) => setState({ data: d, error: '', loading: false }))
      .catch((e: unknown) => setState({ data: null, error: e instanceof Error ? e.message : String(e), loading: false }));
  }, [action, key, enabled]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

/** Wraps a form submit: disables while sending, shows the server's message on failure. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true); setError('');
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong.');
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

/** Choose a file and upload it straight away; shows the uploaded file's name. */
export function FileUpload({ courseId, label, value, onChange }: { courseId: string; label: string; value: FileRef | null; onChange: (f: FileRef | null) => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="lx-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="file"
        className="lx-input"
        aria-describedby={`${id}-hint`}
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.txt,.csv,.jpg,.jpeg,.png,.zip"
        disabled={busy}
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (!f) return;
          setBusy(true); setError('');
          try { onChange(await uploadFile(courseId, f)); } catch (err) { setError(err instanceof Error ? err.message : 'Upload failed.'); } finally { setBusy(false); }
        }}
      />
      <small id={`${id}-hint`}>PDF, Word, PowerPoint, Excel, text, images or zip, up to 3 MB.</small>
      {busy && <p className="lx-meta" role="status">Uploading…</p>}
      {error && <p className="lx-notice lx-notice--error" role="alert">{error}</p>}
      {value && (
        <p className="lx-meta" role="status">
          Attached: <a href={value.url} target="_blank" rel="noopener noreferrer">{value.name}</a> ({fmtSize(value.size)}){' '}
          <button type="button" className="lx-btn lx-btn--small" onClick={() => onChange(null)}>Remove</button>
        </p>
      )}
    </div>
  );
}

/** Link to an uploaded file. */
export function FileLink({ file }: { file?: FileRef | null }) {
  if (!file) return null;
  return <p><a href={file.url} target="_blank" rel="noopener noreferrer">{file.name}<span className="sr-only"> (opens in a new tab)</span></a> <span className="lx-meta">({fmtSize(file.size)})</span></p>;
}
