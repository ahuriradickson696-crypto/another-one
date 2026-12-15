import { ArrowRight, BookOpen, Calendar, Clock, GraduationCap, MapPin, Wallet, ClipboardCheck, Search } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { useApply } from '@/components/ApplyContext';
import { programmesData, SCHOOLS, type Programme } from '@/data/programmes';
import { feeSchedule } from '@/data/university';

/** Typical entry routes by level. Bachelor wording follows the Entry Requirements page. */
const ENTRY: Record<string, string[]> = {
  Bachelor: [
    'Uganda Advanced Certificate of Education (UACE) with at least two principal passes in relevant subjects, or an equivalent qualification recognised for university entry in Uganda.',
    'Uganda Certificate of Education (UCE) with at least five passes including English, or equivalent.',
    'Diploma holders may apply with transcripts and may be considered for credit transfer under the AVIU Credit Transfer & RPL policy.',
    'Mature-age applicants (21 years and above) may be considered where the scheme is offered.',
  ],
  Diploma: [
    'Uganda Certificate of Education (UCE) and Uganda Advanced Certificate of Education (UACE), or a relevant certificate from a recognised institution.',
    'Certified results slips or certificates, and a national ID or passport.',
    'Health programmes may set extra professional conditions (for example required science subjects).',
  ],
  Certificate: [
    'Uganda Certificate of Education (UCE) or an equivalent qualification.',
    'Certified results slips or certificates, and a national ID or passport.',
  ],
  HEC: [
    'Uganda Certificate of Education (UCE), or UACE results that do not yet meet direct university entry.',
  ],
  Masters: [
    'A relevant Bachelor degree from a recognised university, with transcripts.',
    'A CV, two recommendation letters and a national ID or passport.',
    'Some programmes may ask for a concept note or an interview.',
  ],
  'Postgraduate Diploma': [
    'A relevant Bachelor degree from a recognised university, with transcripts.',
    'A CV and a national ID or passport.',
  ],
};

const fact = (icon: typeof Clock, label: string, value: string) => ({ icon, label, value });

export function ProgrammeDetail({ schoolId, programmeId }: { schoolId: string; programmeId: string }) {
  const { openApply } = useApply();
  const school = SCHOOLS.find((s) => s.id === schoolId);
  const p: Programme | undefined = programmesData.find((x) => x.id === programmeId && x.school === schoolId);

  if (!school || !p) {
    return (
      <>
        <SubPageHero
          eyebrow="Programmes"
          title={<>Programme <em>not found</em></>}
          subtitle="We could not find that programme. It may have been renamed. Browse all programmes or use the course finder."
          crumbs={[{ label: 'Programmes', path: '/programmes' }, { label: 'Not found', path: '/programmes' }]}
        />
        <div style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a className="button button-primary" href="/programmes">All programmes</a>
          <a className="button button-outline" href="/study/course-finder">Course finder</a>
        </div>
      </>
    );
  }

  const upcoming = /upcoming programme/i.test(p.description);
  const fee = feeSchedule.find((r) => r.programme.toLowerCase() === p.name.toLowerCase());
  const related = programmesData.filter((x) => x.school === p.school && x.id !== p.id).slice(0, 6);
  const entry = ENTRY[p.level] ?? ENTRY.Bachelor;

  const facts = [
    fact(GraduationCap, 'Award level', p.level),
    fact(Clock, 'Duration', p.duration),
    fact(BookOpen, 'Faculty / school', p.schoolName),
    fact(Calendar, 'Intakes', upcoming ? 'Opening soon' : 'January, May and August'),
    fact(MapPin, 'Campus', 'Nabweru, Wakiso (near Kampala)'),
    fact(ClipboardCheck, 'Status', upcoming ? 'Upcoming, subject to approval' : 'NCHE accredited'),
  ];

  return (
    <div className="page-content">
      <SubPageHero
        eyebrow={`${p.level} · ${p.duration}`}
        title={p.name}
        subtitle={p.schoolName}
        crumbs={[
          { label: 'Programmes', path: '/programmes' },
          { label: school.shortName, path: `/programmes/${school.id}` },
          { label: p.name, path: `/programmes/${school.id}/${p.id}` },
        ]}
      >
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 18 }}>
          {!upcoming && <button type="button" className="button button-light" onClick={() => openApply(p.name)}>Apply for this programme <ArrowRight size={16} /></button>}
          <a className="button button-outline-light" href="/admissions/campus-visits">Book a campus visit</a>
        </div>
      </SubPageHero>

      <section className="section-pad">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> Overview</div>
            <h2>About this <em>programme.</em></h2>
            <p className="body-text">{p.description}</p>
            {upcoming && (
              <div className="info-card" style={{ padding: 16, marginTop: 16 }} role="note">
                <p className="body-small" style={{ margin: 0 }}>This programme is upcoming. Register your interest with Admissions and we will tell you when applications open.</p>
              </div>
            )}

            <h3 className="x-card-title" style={{ marginTop: 32, fontSize: 20 }}>Entry requirements</h3>
            <p className="body-small">Typical requirements for a {p.level.toLowerCase()} at AVIU. Admissions confirms the exact requirements for your qualifications.</p>
            <ul className="body-text x-list" style={{ paddingLeft: 20, lineHeight: 1.7 }}>
              {entry.map((e) => <li key={e}>{e}</li>)}
            </ul>
            <p className="body-small">More detail: <a href="/admissions/entry-requirements">Entry requirements</a> · <a href="/admissions/international">International applicants</a> · <a href="/admissions/credit-transfer">Credit transfer &amp; RPL</a></p>

            <h3 className="x-card-title" style={{ marginTop: 32, fontSize: 20 }}>Course structure</h3>
            <p className="body-text">Teaching runs in semesters, with continuous assessment (coursework and tests) and end-of-semester examinations. The full list of course units for each year is in the programme handbook, which your faculty gives you at registration. Ask the faculty office for a copy before you apply.</p>

            <h3 className="x-card-title" style={{ marginTop: 32, fontSize: 20 }}>How to apply</h3>
            <ol className="body-text x-list" style={{ paddingLeft: 20, lineHeight: 1.8 }}>
              <li>Check the entry requirements above and prepare certified copies of your documents.</li>
              <li>Apply online with the Apply button, or collect a form from the Admissions Office at Nabweru.</li>
              <li>Keep your reference number. You can <a href="/admissions/track">track your application</a> with it.</li>
              <li>If you receive an offer, follow the <a href="/admissions/joining-instructions">joining instructions</a> and register in your intake week.</li>
            </ol>
            {!upcoming && <button type="button" className="button button-primary" onClick={() => openApply(p.name)} style={{ marginTop: 8 }}>Apply for {p.name} <ArrowRight size={16} /></button>}
          </div>

          <aside aria-label="Key facts">
            <div className="info-card" style={{ padding: 22 }}>
              <h2 className="x-card-title" style={{ fontSize: 18, margin: '0 0 14px' }}>Key facts</h2>
              <dl style={{ margin: 0, display: 'grid', gap: 14 }}>
                {facts.map((f) => (
                  <div key={f.label} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <f.icon size={20} style={{ color: 'var(--purple-600)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <div>
                      <dt style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--ink-soft)' }}>{f.label}</dt>
                      <dd style={{ margin: 0, fontWeight: 600 }}>{f.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            <div className="info-card" style={{ padding: 22, marginTop: 16 }}>
              <h2 className="x-card-title" style={{ fontSize: 18, margin: '0 0 10px', display: 'flex', gap: 8, alignItems: 'center' }}><Wallet size={18} aria-hidden="true" /> Fees &amp; funding</h2>
              {fee ? (
                <p className="body-small" style={{ margin: 0 }}><strong>{fee.perSemester}</strong> per semester{fee.notes ? `. ${fee.notes}` : ''}</p>
              ) : (
                <p className="body-small" style={{ margin: 0 }}>Tuition for the next intake is being confirmed. Contact the Bursar or Admissions for a current quote.</p>
              )}
              <p className="body-small" style={{ margin: '10px 0 0' }}>
                <a href="/fees">Fees &amp; payment</a> · <a href="/admissions/scholarships">Scholarships &amp; funding search</a>
              </p>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-pad alt-bg">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Also in {school.shortName}</div><h2>Related <em>programmes.</em></h2></div></div>
          <div className="grid-3" style={{ gap: 16 }}>
            {related.map((r) => (
              <a key={r.id} className="info-card" href={`/programmes/${r.school}/${r.id}`} style={{ padding: 20, display: 'block', textDecoration: 'none', color: 'inherit' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--purple-600)', textTransform: 'uppercase' }}>{r.level} · {r.duration}</span>
                <strong style={{ display: 'block', marginTop: 6 }}>{r.name}</strong>
              </a>
            ))}
          </div>
          <p style={{ marginTop: 20 }}><a className="button button-outline" href="/study/course-finder"><Search size={16} /> Find another course</a></p>
        </section>
      )}
    </div>
  );
}
