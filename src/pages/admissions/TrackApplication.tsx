import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';

type Result = {
  reference: string;
  status: string;
  text: string;
  note: string;
  programme: string;
  intake: string;
  submitted_at: string;
  updated_at: string;
};

const STEPS = ['new', 'reviewing', 'offer'];
const LABEL: Record<string, string> = {
  new: 'Received',
  reviewing: 'Under review',
  incomplete: 'Action needed',
  offer: 'Offer made',
  waitlist: 'Waiting list',
  unsuccessful: 'Unsuccessful',
  withdrawn: 'Withdrawn',
};

const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

export function TrackApplication() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const id = useId();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status', reference, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setResult(data as Result);
      else if (res.status === 503) setError('Online tracking is not available yet. Please call or email the Admissions Office with your reference number.');
      else setError(data.error || 'Could not check your application. Please try again.');
    } catch {
      setError('Could not reach the server. Check your internet connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const stepIndex = result ? STEPS.indexOf(result.status) : -1;
  const statusClass = result ? `x-status x-status--${result.status}` : '';

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.admissions}
        eyebrow="Admissions"
        title={<>Track your <em>application</em></>}
        subtitle="Enter the reference number you received when you applied, and the same email address, to see where your application is."
        crumbs={[{ label: 'Admissions', path: '/admissions' }, { label: 'Track application', path: '/admissions/track' }]}
      />

      <section className="section-pad">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <form className="contact-form" onSubmit={onSubmit} aria-describedby={`${id}-help`}>
            <label htmlFor={`${id}-ref`}>Reference number
              <input id={`${id}-ref`} required value={reference} onChange={(e) => setReference(e.target.value)} placeholder="AVIU-2026-00001" autoComplete="off" spellCheck={false} />
            </label>
            <label htmlFor={`${id}-email`}>Email used to apply
              <input id={`${id}-email`} required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <p id={`${id}-help`} className="body-small" style={{ margin: 0 }}>Your reference number is shown on screen after you apply online, and in the confirmation from Admissions.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={busy}><Search size={16} /> {busy ? 'Checking…' : 'Check status'}</button>
          </form>

          <div aria-live="polite">
            {result ? (
              <div className="info-card" style={{ padding: 24 }}>
                <p className="body-small" style={{ margin: 0 }}>Application {result.reference}</p>
                <h2 className="x-card-title" style={{ fontSize: 22, margin: '6px 0 12px' }}>{result.programme || 'Your application'}</h2>
                <span className={statusClass}>{LABEL[result.status] ?? result.status}</span>
                <p className="body-text" style={{ marginTop: 14 }}>{result.text}</p>
                {result.note && <p className="body-text"><strong>Note from Admissions:</strong> {result.note}</p>}
                {stepIndex >= 0 && (
                  <ol className="x-steps" aria-label="Application progress" style={{ marginTop: 16 }}>
                    {STEPS.map((s, i) => (
                      <li key={s} aria-current={i === stepIndex ? 'step' : undefined} style={{ opacity: i <= stepIndex ? 1 : 0.5 }}>
                        <strong>{LABEL[s]}</strong>{i < stepIndex ? 'Done' : i === stepIndex ? 'Current stage' : 'Next'}
                      </li>
                    ))}
                  </ol>
                )}
                <p className="body-small" style={{ marginTop: 16 }}>
                  Intake: {result.intake || '-'} · Submitted {day(result.submitted_at)} · Last updated {day(result.updated_at)}
                </p>
                {result.status === 'offer' && <a className="button button-primary" href="/admissions/joining-instructions">Joining instructions <ArrowRight size={16} /></a>}
              </div>
            ) : (
              <div className="info-card" style={{ padding: 24 }}>
                <h2 className="x-card-title" style={{ fontSize: 20, marginTop: 0 }}>What happens after you apply</h2>
                <ol className="x-steps">
                  <li><strong>Received</strong>Your application is saved and given a reference number.</li>
                  <li><strong>Under review</strong>Admissions checks your documents against the entry requirements.</li>
                  <li><strong>Decision</strong>You receive an offer, a waiting-list place, or advice on other programmes.</li>
                </ol>
                <p className="body-small">Have not applied yet? <a href="/admissions/how-to-apply">How to apply</a></p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
