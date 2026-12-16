import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { submitForm, type FormKind } from '@/lib/forms';

export type OfficeField = {
  name: 'name' | 'email' | 'phone' | 'topic' | 'message' | 'date' | 'people' | 'amount';
  label: string;
  type?: 'text' | 'email' | 'tel' | 'date' | 'number' | 'textarea' | 'select';
  required?: boolean;
  options?: string[];
  placeholder?: string;
  autoComplete?: string;
};

/**
 * A form that goes to one university office through /api/forms (contact, visit booking,
 * information request, complaint, pledge). It uses the same look as the Contact page form.
 */
export function OfficeForm({
  kind,
  fields,
  submitLabel,
  sentTitle,
  sentText,
}: {
  kind: FormKind;
  fields: OfficeField[];
  submitLabel: string;
  sentTitle: string;
  sentText: ReactNode;
}) {
  const empty = () => Object.fromEntries([...fields.map((f) => [f.name, '']), ['website', '']]) as Record<string, string>;
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'email'>('idle');
  const [error, setError] = useState('');
  const uid = useId();
  const today = new Date().toISOString().slice(0, 10);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!consent) { setError('Please agree to the data processing statement before submitting.'); return; }
    setStatus('sending');
    setError('');
    try {
      setStatus(await submitForm(kind, form));
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'Something went wrong. Please email info@aviu.ac.ug.');
    }
  };

  if (status === 'sent' || status === 'email') {
    return (
      <div className="contact-success" role="status">
        <span className="success-icon"><Check size={25} /></span>
        {status === 'email' ? (
          <><h3>One last step: send the email.</h3><p>Your email app should have opened with your details filled in. Please press Send. If nothing opened, email info@aviu.ac.ug.</p></>
        ) : (
          <><h3>{sentTitle}</h3><p>{sentText}</p></>
        )}
        <button type="button" className="button button-primary" onClick={() => { setStatus('idle'); setConsent(false); setForm(empty()); }}>Send another <ArrowRight size={16} /></button>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      {fields.map((f) => {
        const common = {
          id: `${uid}-${f.name}`,
          name: f.name,
          required: f.required,
          value: form[f.name] ?? '',
          placeholder: f.placeholder,
          autoComplete: f.autoComplete,
        };
        const onChange = (e: { target: { value: string } }) => setForm((s) => ({ ...s, [f.name]: e.target.value }));
        return (
          <label key={f.name} htmlFor={common.id}>
            {f.label}{f.required ? '' : ' (optional)'}
            {f.type === 'textarea' ? (
              <textarea {...common} rows={5} onChange={onChange} />
            ) : f.type === 'select' ? (
              <select {...common} onChange={onChange}>
                <option value="" disabled>Choose…</option>
                {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input {...common} type={f.type ?? 'text'} min={f.type === 'date' ? today : f.type === 'number' ? 1 : undefined} max={f.type === 'number' ? 200 : undefined} onChange={onChange} />
            )}
          </label>
        );
      })}
      <label className="hp-field" aria-hidden="true">Leave this empty<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm((s) => ({ ...s, website: e.target.value }))} /></label>
      <label className="consent-row" style={{ display: 'flex', flexDirection: 'row', gap: 10, alignItems: 'flex-start', textTransform: 'none', letterSpacing: 0, fontWeight: 400, fontSize: 13, lineHeight: 1.5 }}>
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }} />
        <span>I agree that AVIU may process the personal data I have submitted to handle this request, in line with the <a href="/privacy" style={{ color: 'var(--purple-600)', fontWeight: 700 }}>Privacy Policy</a> and the Uganda Data Protection and Privacy Act, 2019.</span>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : submitLabel} <ArrowRight size={16} /></button>
    </form>
  );
}
