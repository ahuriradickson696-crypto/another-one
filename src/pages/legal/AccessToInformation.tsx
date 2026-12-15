import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';
import { OfficeForm } from '@/components/OfficeForm';

const published = [
  { label: 'Policies & legal framework', href: '/about/policies' },
  { label: 'Annual reports', href: '/about/annual-reports' },
  { label: 'Strategic plan', href: '/strategic-plan' },
  { label: 'University organisation', href: '/about/organisation' },
  { label: 'Leadership & governance', href: '/about/leadership' },
  { label: 'Fees & payment', href: '/fees' },
  { label: 'Privacy policy', href: '/privacy' },
  { label: 'Downloads & forms', href: '/downloads' },
];

export function AccessToInformation() {
  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.about}
        eyebrow="Transparency"
        title={<>Access to <em>Information</em></>}
        subtitle="How to find information AVIU already publishes, and how to ask for information that is not on this website."
        crumbs={[{ label: 'About', path: '/about' }, { label: 'Access to information', path: '/access-to-information' }]}
      />

      <section className="section-pad">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2>Already <em>published.</em></h2>
            <p className="body-text">Much of what people ask for is already public. Please check these pages first:</p>
            <ul className="body-text x-list" style={{ paddingLeft: 20, lineHeight: 1.9 }}>
              {published.map((p) => <li key={p.href}><a href={p.href}>{p.label}</a></li>)}
            </ul>
          </div>
          <div>
            <h2>Making a <em>request.</em></h2>
            <ol className="x-steps">
              <li><strong>Describe what you need</strong>Be as specific as you can: the subject, the time period and the format you want (for example a copy or a summary).</li>
              <li><strong>We acknowledge it</strong>The University Secretary&apos;s office records your request and tells you if we need more detail.</li>
              <li><strong>We respond</strong>We aim to reply within 21 days, in line with the spirit of Uganda&apos;s Access to Information Act, 2005.</li>
            </ol>
            <p className="body-small">Some information may be withheld, for example other people&apos;s personal data (protected by the Data Protection and Privacy Act, 2019), student records, commercially confidential information or anything that could put someone&apos;s safety at risk. If we withhold anything we will tell you why.</p>
            <p className="body-small"><strong>Your own personal data?</strong> Ask for it the same way. We will check your identity before releasing it.</p>
          </div>
        </div>
      </section>

      <section className="section-pad alt-bg">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <h2>Request <em>information.</em></h2>
            <p className="body-text">Send your request to the University Secretary with this form, or by letter to the University Secretary, Avance International University, Nabweru, Wakiso.</p>
          </div>
          <OfficeForm
            kind="info-request"
            submitLabel="Send request"
            sentTitle="Request received."
            sentText="The University Secretary's office will acknowledge your request and reply within 21 days."
            fields={[
              { name: 'name', label: 'Full name or organisation', required: true, autoComplete: 'name' },
              { name: 'email', label: 'Email address', type: 'email', required: true, autoComplete: 'email' },
              { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel' },
              { name: 'topic', label: 'Type of request', type: 'select', required: true, options: ['General information about AVIU', 'My own personal data', 'Media or research request', 'Other'] },
              { name: 'message', label: 'What information do you need?', type: 'textarea', required: true },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
