import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';
import { OfficeForm } from '@/components/OfficeForm';

export function AppealsComplaints() {
  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.studentLife || pageImages.home}
        eyebrow="Current students"
        title={<>Appeals &amp; <em>Complaints</em></>}
        subtitle="If something has gone wrong, you have the right to be heard fairly. This page explains how to raise a concern, appeal an academic decision and what happens next."
        crumbs={[{ label: 'Student Life', path: '/student-life' }, { label: 'Appeals & complaints', path: '/students/appeals-complaints' }]}
      />

      <section className="section-pad">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2>Raising a <em>complaint.</em></h2>
            <p className="body-text">A complaint is about a service, facility or the way you were treated, for example teaching, administration, accommodation or behaviour by staff or students.</p>
            <ol className="x-steps">
              <li><strong>Talk to the person or office first</strong>Many problems are solved quickly by your lecturer, head of department or the office concerned.</li>
              <li><strong>Make a formal complaint</strong>If that does not work, put it in writing with the form on this page, or by letter to the Dean of Students. Give dates, names and what outcome you want.</li>
              <li><strong>Investigation</strong>The complaint goes to the right office. We aim to acknowledge it within 5 working days and give a full answer within 20 working days.</li>
              <li><strong>Review</strong>If you are not satisfied with the outcome, you can ask the University Secretary for a review.</li>
            </ol>
          </div>
          <div>
            <h2>Appealing an <em>academic decision.</em></h2>
            <p className="body-text">An academic appeal asks the university to look again at a decision about your marks, progression, a malpractice finding or a discontinuation.</p>
            <ol className="x-steps">
              <li><strong>Remark request</strong>Ask your faculty for a remark within the time stated on the results notice. A remarking fee may apply.</li>
              <li><strong>Faculty appeal</strong>If you still disagree, appeal in writing to the Dean of your faculty with your reasons and evidence.</li>
              <li><strong>Senate appeal</strong>A final appeal goes through the Academic Registrar to the appeals committee of the University Senate.</li>
            </ol>
            <p className="body-small">You cannot appeal against academic judgement alone (simply disagreeing with a mark). Valid grounds include a procedural error, unfair treatment, or circumstances that were not known when the decision was made.</p>
          </div>
        </div>
      </section>

      <section className="section-pad alt-bg">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2>Our <em>promises.</em></h2>
            <ul className="body-text x-list" style={{ paddingLeft: 20, lineHeight: 1.8 }}>
              <li>Your complaint is handled confidentially and only shared with staff who need to act on it.</li>
              <li>You will not be treated unfairly for raising a concern in good faith.</li>
              <li>You may bring a friend or a Guild representative to any meeting.</li>
              <li>Harassment, sexual harassment and discrimination are taken seriously under the <a href="/equality-policy">Equality policy</a>. If you are in danger, see <a href="/contact/campus-safety">Campus safety</a>.</li>
            </ul>
          </div>
          <OfficeForm
            kind="complaint"
            submitLabel="Send to the Dean of Students"
            sentTitle="Your concern has been sent."
            sentText="The Dean of Students office will acknowledge it within 5 working days."
            fields={[
              { name: 'name', label: 'Full name', required: true, autoComplete: 'name' },
              { name: 'email', label: 'Email address', type: 'email', required: true, autoComplete: 'email' },
              { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
              { name: 'topic', label: 'Type', type: 'select', required: true, options: ['Complaint about a service', 'Academic appeal or remark', 'Harassment or discrimination', 'Something else'] },
              { name: 'message', label: 'What happened, and what outcome would you like? Include your registration number.', type: 'textarea', required: true },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
