import { Mail, Phone, MapPin } from 'lucide-react';
import { universityInfo } from '@/data/university';

type FooterLink = { label: string; path: string; external?: boolean };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Study & Admissions',
    links: [
      { label: 'All programmes', path: '/programmes' },
      { label: 'Undergraduate', path: '/prospective/undergraduates' },
      { label: 'Postgraduate', path: '/prospective/graduates' },
      { label: 'How to apply', path: '/admissions/how-to-apply' },
      { label: 'Fees & funding', path: '/fees-and-funding' },
      { label: 'Open days', path: '/open-days' },
    ],
  },
  {
    title: 'About AVIU',
    links: [
      { label: 'Our story', path: '/about' },
      { label: 'University Anthem', path: '/about/anthem' },
      { label: 'Leadership', path: '/about/leadership' },
      { label: 'Campus', path: '/about/campus' },
      { label: 'Careers', path: '/about/careers' },
      { label: 'Alumni', path: '/alumni' },
      { label: 'Strategic plan', path: '/strategic-plan' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Library', path: '/libraries' },
      { label: 'Research', path: '/research' },
      { label: 'News', path: '/news' },
      { label: 'Events', path: '/events' },
      { label: 'Downloads', path: '/downloads' },
      { label: 'Contact us', path: '/contact' },
    ],
  },
  {
    title: 'Quick Links',
    links: [
      { label: 'Student Portal', path: 'https://elearning.aviu.ac.ug/', external: true },
      { label: 'Staff Portal', path: 'https://staff.aviu.ac.ug/', external: true },
      { label: 'E-Library', path: 'https://library.aviu.ac.ug/', external: true },
      { label: 'Campus Map', path: '/map' },
      { label: 'Accessibility', path: '/legal/accessibility' },
      { label: 'Report an issue', path: '/contact' },
    ],
  },
];

const legalLinks: FooterLink[] = [
  { label: 'Privacy', path: '/legal/privacy' },
  { label: 'Cookies', path: '/legal/cookies' },
  { label: 'Accessibility', path: '/legal/accessibility' },
  { label: 'Terms', path: '/terms' },
];

/** Internal links are handled by the router; external ones open in a new tab and say so. */
function FLink({ link, className = 'footer-link', style }: { link: FooterLink; className?: string; style?: React.CSSProperties }) {
  if (!link.external) {
    return <a className={className} href={link.path} style={style}>{link.label}</a>;
  }
  return (
    <a className={className} href={link.path} target="_blank" rel="noopener noreferrer" style={style}>
      {link.label}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

const telHref = (phone: string) => 'tel:' + phone.split('/')[0].replace(/[^\d+]/g, '');

export function Footer() {
  return (
    <footer className="site-footer" style={{ backgroundImage: "linear-gradient(rgba(66,22,105,0.88), rgba(43,14,70,0.92)), url('/images/footer-bg.jpg')", backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat", borderTop: "1px solid #e0d4ee", padding: "60px 0 20px", color: "#ffffff" }}>
      <div className="footer-container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>

        {/* TOP SECTION: Logo, Contact & Links */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '40px', marginBottom: '48px' }}>

          {/* Brand & Contact */}
          <div>
            <a className="footer-link" href="/" aria-label="AVIU International University, home" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', marginBottom: '20px' }}>
              <img src="/images/aviu-logo.png" alt="" width={48} height={48} loading="lazy" style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
              <span aria-hidden="true" style={{ display: 'flex', flexDirection: 'column' }}>
                <strong style={{ fontSize: '18px', letterSpacing: '.18em', color: '#ffffff', lineHeight: 1 }}>AVIU</strong>
                <small style={{ fontSize: '0.6rem', letterSpacing: '.12em', fontWeight: 700, color: '#ddd6fe' }}>INTERNATIONAL UNIVERSITY</small>
              </span>
            </a>
            <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'rgba(255,255,255,0.9)', marginBottom: '20px' }}>
              NCHE-accredited private university. Intakes: January, May & August.
            </p>
            <address style={{ fontStyle: 'normal', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', color: 'rgba(255,255,255,0.9)' }}>
              <span style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}><MapPin size={16} aria-hidden="true" style={{ marginTop: '2px', color: '#ddd6fe', flexShrink: 0 }} /> {universityInfo.address}</span>
              <a className="footer-link" href={telHref(universityInfo.phone)} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}><Phone size={16} aria-hidden="true" style={{ color: '#ddd6fe', flexShrink: 0 }} /> {universityInfo.phone}</a>
              <a className="footer-link" href={`mailto:${universityInfo.email}`} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}><Mail size={16} aria-hidden="true" style={{ color: '#ddd6fe', flexShrink: 0 }} /> {universityInfo.email}</a>
            </address>
          </div>

          {/* Link Columns */}
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="footer-heading">{col.title}</h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <FLink link={l} style={{ fontSize: '13px', textDecoration: 'none' }} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* BOTTOM SECTION: Legal & Copyright */}
        <div style={{ borderTop: '1px solid rgba(224,212,238,0.4)', paddingTop: '24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px', fontSize: '12px', color: 'rgba(255,255,255,0.9)' }}>
          <span>© {new Date().getFullYear()} Avance International University (AVIU)</span>
          <nav aria-label="Legal" style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
            {legalLinks.map((l) => (
              <FLink key={l.path} link={l} style={{ textDecoration: 'none' }} />
            ))}
          </nav>
          <span>
            NCHE Accredited ·{' '}
            <FLink link={{ label: 'unche.or.ug', path: 'https://unche.or.ug/', external: true }} style={{ color: '#ddd6fe', textDecoration: 'none' }} />
          </span>
        </div>

      </div>
    </footer>
  );
}
