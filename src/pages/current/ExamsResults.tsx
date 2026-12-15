import { CalendarClock, FileCheck2, RotateCcw, ShieldCheck, ArrowRight } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';

const rules = [
  'Bring your student ID and examination card to every paper. You will not be admitted without them.',
  'Clear all tuition for the semester before examinations. The Bursar issues examination clearance.',
  'Arrive at least 30 minutes early. Late arrivals after the first 30 minutes are not normally admitted.',
  'Phones, smart watches, notes and bags stay outside the examination room unless the paper allows them.',
  'Any form of cheating or impersonation is examination malpractice and is handled under the university regulations.',
];

export function ExamsResults() {
  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.studentLife || pageImages.home}
        eyebrow="Current students"
        title={<>Exams &amp; <em>Results</em></>}
        subtitle="Examination timetables, rules for the exam room, how results are released, and what to do if you miss or fail a paper."
        crumbs={[{ label: 'Student Life', path: '/student-life' }, { label: 'Exams & results', path: '/students/exams-results' }]}
      />

      <section className="section-pad">
        <div className="grid-3" style={{ gap: 16, marginBottom: 36 }}>
          <a className="info-card" href="/student-life/timetables" style={{ padding: 22, display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <CalendarClock size={22} style={{ color: 'var(--purple-600)' }} aria-hidden="true" />
            <strong style={{ display: 'block', margin: '8px 0 4px' }}>Exam timetables</strong>
            <span className="body-small">Final exam and test (CAT) timetables from the Academic Registrar.</span>
          </a>
          <a className="info-card" href="/academic-calendar" style={{ padding: 22, display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <FileCheck2 size={22} style={{ color: 'var(--purple-600)' }} aria-hidden="true" />
            <strong style={{ display: 'block', margin: '8px 0 4px' }}>Academic calendar</strong>
            <span className="body-small">Examination weeks, results release and registration dates.</span>
          </a>
          <a className="info-card" href="/students/appeals-complaints" style={{ padding: 22, display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <ShieldCheck size={22} style={{ color: 'var(--purple-600)' }} aria-hidden="true" />
            <strong style={{ display: 'block', margin: '8px 0 4px' }}>Appeals</strong>
            <span className="body-small">Ask for a remark or appeal a decision about your results.</span>
          </a>
        </div>

        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2>Before and during <em>examinations.</em></h2>
            <ul className="body-text x-list" style={{ paddingLeft: 20, lineHeight: 1.8 }}>
              {rules.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="body-small">Students with a disability or a medical condition can ask for extra time or other arrangements. Apply to the Examinations Officer through your faculty at least two weeks before the exams, with supporting documents.</p>
          </div>
          <div>
            <h2>How your work is <em>marked.</em></h2>
            <p className="body-text">Each course unit combines continuous assessment (coursework, tests and practicals) with an end-of-semester examination. The course outline you receive in the first week states the weighting and the pass mark for that unit.</p>
            <p className="body-text">Marks are checked by the department, reviewed by an external examiner where required, and approved by the faculty board and the University Senate before release.</p>
          </div>
        </div>
      </section>

      <section className="section-pad alt-bg">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Results</div><h2>Getting your <em>results.</em></h2></div></div>
        <ol className="x-steps">
          <li><strong>Release</strong>Approved results are released by the Academic Registrar after the Senate meeting. Your faculty tells you how to view them.</li>
          <li><strong>Check</strong>If a mark is missing or looks wrong, report it to your faculty office within the period stated on the results notice.</li>
          <li><strong>Transcripts</strong>Official transcripts and testimonials are requested from the Academic Registrar&apos;s office. Clear any outstanding fees first.</li>
        </ol>
      </section>

      <section className="section-pad">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2 style={{ display: 'flex', gap: 10, alignItems: 'center' }}><RotateCcw size={24} aria-hidden="true" /> Missed or failed <em>a paper?</em></h2>
            <p className="body-text"><strong>Missed an exam for a good reason</strong> (illness, bereavement or another emergency)? Tell your faculty as soon as you can and submit evidence such as a medical form. If accepted, you sit the paper at the next special or supplementary sitting without penalty.</p>
            <p className="body-text"><strong>Failed a course unit?</strong> You can normally sit a supplementary (retake) examination. Fees and the maximum mark for a retake are set in the academic regulations. Repeated failure can lead to repeating the course unit or the year.</p>
          </div>
          <div className="info-card" style={{ padding: 24 }}>
            <h3 className="x-card-title" style={{ marginTop: 0, fontSize: 18 }}>Who to contact</h3>
            <p className="body-small"><strong>Examinations Officer</strong>: exam arrangements, clashes and malpractice cases.</p>
            <p className="body-small"><strong>Academic Registrar</strong>: results, transcripts and certificates. registrar@aviu.ac.ug</p>
            <p className="body-small"><strong>Your faculty office</strong>: missing marks, retakes and course units.</p>
            <a className="button button-primary" href="/contact/directory">Staff &amp; department directory <ArrowRight size={16} /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
