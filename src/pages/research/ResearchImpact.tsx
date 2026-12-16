import { useMemo, useState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';
import { researchProjects } from '@/data/university';
import { staffDirectory } from '@/data/staffDirectory';

/** Deans, heads of department and coordinators: the people the media and partners usually ask for. */
const experts = staffDirectory.filter((s) => /^(Dean|HOD|Principal|Coordinator - Virtual|Quality Assurance|Researcher)/.test(s.role));

export function ResearchImpact() {
  const areas = useMemo(() => ['All', ...Array.from(new Set(experts.map((e) => e.dept)))], []);
  const [area, setArea] = useState('All');
  const shown = experts.filter((e) => area === 'All' || e.dept === area);

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.research}
        eyebrow="Research"
        title={<>Research <em>Impact</em> &amp; Experts</>}
        subtitle="How AVIU research reaches communities in Uganda, and who to contact for comment, collaboration or partnership."
        crumbs={[{ label: 'Research', path: '/research' }, { label: 'Impact & experts', path: '/research/impact' }]}
      />

      <section className="section-pad">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Projects</div><h2>Research that <em>matters locally.</em></h2></div></div>
        <div className="grid-2" style={{ gap: 16 }}>
          {researchProjects.map((p) => (
            <article key={p.title} className="info-card" style={{ padding: 22 }}>
              <span className={p.status === 'Completed' ? 'x-status x-status--offer' : 'x-status'}>{p.status}</span>
              <h3 className="x-card-title" style={{ fontSize: 18, margin: '12px 0 6px' }}>{p.title}</h3>
              <p className="body-small" style={{ margin: '0 0 8px' }}>{p.lead} · {p.faculty}</p>
              <p className="body-small">{p.description}</p>
            </article>
          ))}
        </div>
        <p style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a className="button button-outline" href="/research/publications">Publications &amp; repository</a>
          <a className="button button-outline" href="/research/centres">Research centres</a>
          <a className="button button-outline" href="/student-life/community-engagement">Community engagement</a>
        </p>
      </section>

      <section className="section-pad alt-bg" aria-labelledby="experts-heading">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> For media &amp; partners</div><h2 id="experts-heading">Find an <em>expert.</em></h2></div></div>
        <p className="body-text" style={{ maxWidth: 720 }}>Journalists, government and partner organisations can reach AVIU academic leaders through the University Secretary&apos;s office. Tell us the topic and your deadline and we will connect you with the right person.</p>
        <div className="x-filter">
          <label>Subject area
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <p className="body-small" style={{ margin: 0 }} aria-live="polite">{shown.length} contacts</p>
        </div>
        <div className="grid-3" style={{ gap: 12 }}>
          {shown.map((e) => (
            <div key={e.name} className="info-card" style={{ padding: 16 }}>
              <strong style={{ display: 'block' }}>{e.name}</strong>
              <span className="body-small">{e.role}</span>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 24 }}>
          <a className="button button-primary" href="mailto:info@aviu.ac.ug?subject=Media%20%2F%20expert%20request"><Mail size={16} /> Request an expert</a>{' '}
          <a className="text-link" href="/contact/directory">Full staff directory <ArrowRight size={14} /></a>
        </p>
      </section>
    </div>
  );
}
