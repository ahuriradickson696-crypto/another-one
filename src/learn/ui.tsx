import { useCallback, useEffect, useId, useState, type ReactNode } from 'react';
import { ApiError, call } from './api';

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
