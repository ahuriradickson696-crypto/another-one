import { Heart, GraduationCap, Building2, Users, FlaskConical, BookOpen } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';
import { OfficeForm } from '@/components/OfficeForm';

export function Giving() {
  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.about}
        eyebrow="Support AVIU"
        title={<>Give to <em>AVIU</em></>}
        subtitle="Invest in students, laboratories, library resources and community programmes."
        crumbs={[{ label: 'Home', path: '/' }, { label: 'Giving', path: '/giving' }]}
      />
      <section className="section-pad">
        <div className="grid-2" style={{ gap: 28, alignItems: 'center', marginBottom: 36 }}>
          <div>
            <p className="body-text">
              Every gift — whether a one-time scholarship contribution or a multi-year partnership — helps AVIU deliver on its mission of transformative, innovative higher education.
            </p>
            <p className="body-text">
              Donors receive stewardship updates through Alumni &amp; Development. Formal receipts and recognition follow university financial procedures.
            </p>
          </div>
          <img src="/images/award-ceremony.jpg" alt="Award and recognition ceremony" className="media-img" width={738} height={414} decoding="async" loading="lazy" />
        </div>
        <div className="grid-3" style={{ gap: 16, marginBottom: 32 }}>
          {[
            { icon: GraduationCap, title: 'Scholarships & bursaries', text: 'Support academically strong students who need financial assistance to complete Bachelor programmes.' },
            { icon: Building2, title: 'Learning spaces', text: 'Contribute to classrooms, simulation labs and campus improvements at Nabweru.' },
            { icon: BookOpen, title: 'Library & digital resources', text: 'Expand print and e-collections so students can research effectively.' },
            { icon: FlaskConical, title: 'Research & innovation', text: 'Seed funding for student projects, conference participation and the Innovation Hub.' },
            { icon: Users, title: 'Community engagement', text: 'Underwrite outreach days, school partnerships and public health education drives.' },
            { icon: Heart, title: 'Unrestricted support', text: 'Allow leadership to allocate funds where need is greatest within policy.' },
          ].map((x) => (
            <div className="info-card" key={x.title} style={{ padding: 20 }}>
              <x.icon size={22} style={{ color: 'var(--purple-600)', marginBottom: 8 }} />
              <strong style={{ display: 'block', marginBottom: 6 }}>{x.title}</strong>
              <p className="body-small">{x.text}</p>
            </div>
          ))}
        </div>
        <img src="/images/graduand-portrait.jpg" alt="Graduand" className="media-img" style={{ marginBottom: 24 }} width={678} height={452} decoding="async" loading="lazy" />
        <div className="grid-2" style={{ gap: 28, alignItems: 'start', marginBottom: 28 }}>
          <div>
            <h2 style={{ marginTop: 0 }}>Make a <em>pledge.</em></h2>
            <p className="body-text">Tell us what you would like to support and how much you plan to give. The University Secretary or Alumni office will contact you with the official payment details (bank or mobile money) and send a formal receipt once your gift arrives.</p>
            <p className="body-small">For your safety, AVIU never asks for card numbers or PINs on this website, by phone or by WhatsApp. Only pay into accounts confirmed in writing by the University Bursar.</p>
          </div>
          <OfficeForm
            kind="pledge"
            submitLabel="Send my pledge"
            sentTitle="Thank you for your pledge."
            sentText="The Alumni & Development office will contact you within two business days with payment details and a receipt."
            fields={[
              { name: 'name', label: 'Your name or organisation', required: true, autoComplete: 'name' },
              { name: 'email', label: 'Email address', type: 'email', required: true, autoComplete: 'email' },
              { name: 'phone', label: 'Phone / WhatsApp', type: 'tel', autoComplete: 'tel' },
              { name: 'topic', label: 'What would you like to support?', type: 'select', required: true, options: ['Scholarships & bursaries', 'Learning spaces', 'Library & digital resources', 'Research & innovation', 'Community engagement', 'Unrestricted support'] },
              { name: 'amount', label: 'Amount you plan to give (e.g. UGX 500,000)', placeholder: 'UGX' },
              { name: 'message', label: 'Anything else we should know', type: 'textarea' },
            ]}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <a className="btn btn-primary" href="/about/alumni">Alumni &amp; donors</a>
          <a className="btn btn-outline" href="/contact">Contact</a>
          <a className="btn btn-outline" href="/strategic-plan">Strategic plan</a>
        </div>
      </section>
    </div>
  );
}
