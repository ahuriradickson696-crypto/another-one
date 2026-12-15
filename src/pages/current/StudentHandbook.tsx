import { BookOpen, ArrowRight } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';

const sections = [
  { title: 'Registration', text: 'Register every semester within the registration window on the academic calendar. Late registration may carry a fee. You must be registered to attend classes, use AVIU Learn and sit examinations.', link: { href: '/academic-calendar', label: 'Academic calendar' } },
  { title: 'Fees and clearance', text: 'Pay tuition in the instalments set by the Bursar. Keep every receipt. Examination clearance, results and transcripts depend on clearing fees.', link: { href: '/fees', label: 'Fees & payment' } },
  { title: 'Attendance', text: 'Attend all lectures, tutorials, practicals and placements. Students who miss a large share of a course unit may not be allowed to sit its examination. Tell your lecturer if you are ill.', link: null },
  { title: 'Teaching and online learning', text: 'Course notes, assignments, quizzes and announcements are on AVIU Learn. Check it, and your email, every day.', link: { href: '/learn', label: 'AVIU Learn' } },
  { title: 'Assessment and exams', text: 'Every course unit mixes coursework and an examination. Examination rules, results and retakes are explained on the exams page.', link: { href: '/students/exams-results', label: 'Exams & results' } },
  { title: 'Academic honesty', text: 'Submit only your own work and reference every source you use. Plagiarism, copying, impersonation and cheating are academic misconduct and can lead to failing the unit, suspension or dismissal.', link: null },
  { title: 'Conduct', text: 'Treat everyone with respect. Bullying, harassment, discrimination, violence, drugs and damage to property are not allowed on campus or in placements.', link: { href: '/equality-policy', label: 'Equality policy' } },
  { title: 'Dress code and placements', text: 'Dress smartly for class. Clinical, school practice and industrial placements have their own uniform and conduct rules, set by your faculty.', link: null },
  { title: 'Deferring or leaving', text: 'To take time out (dead year) or withdraw, apply in writing to the Academic Registrar through your faculty. Leaving without permission can mean losing your place.', link: null },
  { title: 'Support and wellbeing', text: 'The Dean of Students, the University Chaplain and the health centre support you with personal, health and financial difficulties.', link: { href: '/student-life/health', label: 'Health & wellbeing' } },
  { title: 'Complaints and appeals', text: 'If something goes wrong, there is a clear process to raise a complaint or appeal a decision.', link: { href: '/students/appeals-complaints', label: 'Appeals & complaints' } },
  { title: 'Your data', text: 'AVIU processes your personal data under the Uganda Data Protection and Privacy Act, 2019.', link: { href: '/privacy', label: 'Privacy policy' } },
];

export function StudentHandbook() {
  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.studentLife || pageImages.home}
        eyebrow="Current students"
        title={<>Student <em>Handbook</em></>}
        subtitle="The essential rules and services for every AVIU student, in one place. Your faculty handbook adds the details for your programme."
        crumbs={[{ label: 'Student Life', path: '/student-life' }, { label: 'Student handbook', path: '/students/handbook' }]}
      />
      <section className="section-pad">
        <div className="info-card" style={{ padding: 18, marginBottom: 28, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <BookOpen size={20} style={{ color: 'var(--purple-600)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <p className="body-small" style={{ margin: 0 }}>This is a summary. The official university regulations and your faculty handbook take priority if anything differs. Copies are on the <a href="/downloads">Downloads &amp; forms</a> page or from your faculty office.</p>
        </div>
        <nav aria-label="Handbook sections" style={{ marginBottom: 24 }}>
          <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 8, listStyle: 'none', padding: 0, margin: 0 }}>
            {sections.map((s, i) => (
              <li key={s.title}><a href={`#hb-${i}`} className="x-status">{s.title}</a></li>
            ))}
          </ul>
        </nav>
        <div className="grid-2" style={{ gap: 16 }}>
          {sections.map((s, i) => (
            <article id={`hb-${i}`} key={s.title} className="info-card" style={{ padding: 22 }}>
              <h2 className="x-card-title" style={{ fontSize: 19, margin: '0 0 8px' }}>{s.title}</h2>
              <p className="body-small">{s.text}</p>
              {s.link && <a className="text-link" href={s.link.href}>{s.link.label} <ArrowRight size={14} /></a>}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
