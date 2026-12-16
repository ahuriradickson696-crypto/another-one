import { ArrowRight, MapPin, Calendar, Users, Monitor } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { BackgroundCarousel } from '@/components/BackgroundCarousel';
import { pageImages } from '@/data/pageImages';
import { OfficeForm } from '@/components/OfficeForm';

const visitOptions = [
  { icon: Calendar, title: 'Open Days', description: 'Our open days give prospective students and families a full campus experience. Tour facilities, meet faculty, attend sample lectures, and speak with current students. Held three times per year before each intake.' },
  { icon: MapPin, title: 'Guided Campus Tours', description: 'Book a personalised tour led by a student ambassador. Available weekdays at 10:00 AM and 2:00 PM. Includes library, labs, lecture halls, sports facilities, and the innovation centre.' },
  { icon: Monitor, title: 'Virtual Campus Tour', description: 'Can\'t visit in person? Explore our campus online with a 360-degree virtual tour. Walk through the library, innovation centre, nursing simulation lab, and lecture halls from your browser.' },
  { icon: Users, title: 'Info Sessions & Webinars', description: 'Join live online info sessions hosted by faculty and admissions staff. Learn about programmes, fees, and career outcomes. Sessions are recorded and available on demand.' },
];

export function CampusVisits() {

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.admissions}
        eyebrow="Experience campus"
        title={<>Campus <em>Visits</em></>}
        subtitle="The best way to know if AVIU is right for you is to visit. Join an open day, book a guided tour, or explore our campus virtually from anywhere in the world."
        crumbs={[{ label: 'Home', path: '/' }, { label: 'Admissions', path: '/admissions' }, { label: 'Campus Visits', path: '/admissions/campus-visits' }]}
      />

      <section className="section-pad">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> Plan your visit</div>
            <h2>Four ways to <em>experience AVIU.</em></h2>
          </div>
        </div>
        <div className="library-grid">
          {visitOptions.map((opt) => (
            <article className="library-card" key={opt.title}>
              <span className="library-icon"><opt.icon size={24} strokeWidth={1.5} /></span>
              <strong>{opt.title}</strong>
              <p>{opt.description}</p>
              <a className="text-link" href="/contact">
                Book now <ArrowRight size={15} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="section-pad alt-bg">
        <div className="two-col-layout">
          <div className="col-half">
            <div className="eyebrow"><span className="eyebrow-line" /> Upcoming open days</div>
            <h2>Mark your <em>calendar.</em></h2>
            <p>Open days are held before each intake. They are free to attend but registration is required. Each open day runs from 10:00 AM to 3:00 PM and includes lunch.</p>
          </div>
          <div className="col-half">
            <div className="calendar-key-dates">
              <div className="calendar-date-row"><span><Calendar size={14} /> October Open Day</span><strong>25 Oct 2026</strong></div>
              <div className="calendar-date-row"><span><Calendar size={14} /> January Open Day</span><strong>12 Dec 2026</strong></div>
              <div className="calendar-date-row"><span><Calendar size={14} /> February Open Day</span><strong>20 Feb 2027</strong></div>
              <div className="calendar-date-row"><span><Calendar size={14} /> June Open Day</span><strong>15 Jun 2027</strong></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad" id="book" aria-labelledby="book-heading">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> Book online</div>
            <h2 id="book-heading">Book a tour or <em>open day place.</em></h2>
            <p className="body-text">Choose the kind of visit and your preferred date. The Admissions Office confirms your booking by email or phone within two business days. Guided tours run on weekdays at 10:00 AM and 2:00 PM.</p>
            <p className="body-small">Need step-free access or other support on the day? Say so in the message box and we will arrange it.</p>
          </div>
          <OfficeForm
            kind="visit"
            submitLabel="Request booking"
            sentTitle="Booking request received."
            sentText="The Admissions Office will confirm your visit within two business days."
            fields={[
              { name: 'name', label: 'Full name', required: true, autoComplete: 'name' },
              { name: 'email', label: 'Email address', type: 'email', required: true, autoComplete: 'email' },
              { name: 'phone', label: 'Phone / WhatsApp', type: 'tel', required: true, autoComplete: 'tel' },
              { name: 'topic', label: 'Type of visit', type: 'select', required: true, options: ['Open day', 'Guided campus tour (10:00 AM)', 'Guided campus tour (2:00 PM)', 'Online info session'] },
              { name: 'date', label: 'Preferred date', type: 'date', required: true },
              { name: 'people', label: 'Number of people', type: 'number', required: true },
              { name: 'message', label: 'Programmes you are interested in, or access needs', type: 'textarea' },
            ]}
          />
        </div>
      </section>

      <section className="cta-section">
        <BackgroundCarousel images={pageImages.admissions} overlay={0.88} />
        <div>
          <div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> Visit us</div>
          <h2>Book your campus visit.</h2>
          <p>Use the booking form above, or contact Admissions to schedule a tour.</p>
        </div>
        <a className="button button-light" href="#book">Book a visit <ArrowRight size={17} /></a>
      </section>
    </div>
  );
}
