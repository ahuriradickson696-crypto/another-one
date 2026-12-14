import { useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, X, BookOpen, GraduationCap } from 'lucide-react';
import { faculties } from '@/data/university';
import { SubPageHero } from '@/components/SubPageHero';

const levelFilters = ['All', 'Certificate', 'Diploma', 'Bachelor', 'Postgraduate Diploma', 'Masters', 'PhD'] as const;

export function Study() {
  const [levelFilter, setLevelFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const allProgrammes = useMemo(
    () =>
      faculties.flatMap((f) =>
        f.programs.map((p) => ({
          name: p.name,
          description: p.description ?? '',
          duration: p.duration,
          level: p.level,
          discipline: p.discipline ?? '',
          facultyName: f.shortName,
          facultyId: f.id,
          lastAccreditation: p.lastAccreditation,
          reviewYear: p.reviewYear,
          campus: p.campus,
        }))
      ),
    []
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProgrammes.filter((p) => {
      if (levelFilter !== 'All' && p.level !== levelFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.facultyName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [allProgrammes, levelFilter, searchQuery]);

  return (
    <div className="page-content">
      <SubPageHero
        eyebrow="Academics"
        title={<>Programmes by <em>faculty</em></>}
        subtitle="Accredited programmes across Education, Business & ICT, Nursing & Health Sciences, and Social Sciences. Research-oriented teaching, practical placements and clear pathways."
        crumbs={[{ label: 'Programmes', path: '/programmes' }, { label: 'By faculty', path: '/study/catalogue' }]}
      >
        <div className="hero-chips">
          <span className="hero-chip"><strong>{allProgrammes.length}</strong> programmes</span>
          <span className="hero-chip"><strong>{faculties.length}</strong> faculties</span>
        </div>
      </SubPageHero>

      {/* CATALOGUE */}
      <section className="section-pad">
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 36px)', marginBottom: 8, color: '#421669' }}>
            Browse our <em>full programme catalogue</em>
          </h2>
          <p style={{ color: '#5a4b6b', marginBottom: 28 }}>
            {filtered.length === allProgrammes.length
              ? `${allProgrammes.length} programmes available`
              : `Showing ${filtered.length} of ${allProgrammes.length} programmes`}
          </p>

          {/* SEARCH */}
          <div style={{ position: 'relative', maxWidth: 480, marginBottom: 20 }}>
            <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#8a7fa0' }} />
            <input
              type="search"
              placeholder="Search by programme, faculty or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '12px 42px', borderRadius: 10, border: '1px solid #e0d4ee', fontSize: 15, outline: 'none' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#8a7fa0' }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* FILTERS */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 32 }}>
            {levelFilters.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setLevelFilter(level)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 999,
                  border: levelFilter === level ? '1px solid #421669' : '1px solid #e0d4ee',
                  background: levelFilter === level ? '#421669' : '#fff',
                  color: levelFilter === level ? '#fff' : '#421669',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {level}
              </button>
            ))}
          </div>

          {/* LIST */}
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', background: '#f9f6fd', borderRadius: 12, border: '1px dashed #e0d4ee' }}>
              <BookOpen size={40} style={{ color: '#8a7fa0', marginBottom: 12 }} />
              <p style={{ fontSize: 16, color: '#5a4b6b' }}>No programmes match your filters.</p>
              <button
                type="button"
                onClick={() => { setLevelFilter('All'); setSearchQuery(''); }}
                style={{ marginTop: 16, padding: '10px 24px', background: '#421669', color: '#fff', border: 'none', borderRadius: 999, cursor: 'pointer', fontSize: 14 }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
              {filtered.map((p, i) => (
                <article
                  key={`${p.name}-${i}`}
                  style={{
                    border: '1px solid #e0d4ee',
                    borderRadius: 14,
                    padding: '24px 22px',
                    background: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#421669', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
                    <GraduationCap size={16} />
                    <span>{p.level}</span>
                    {p.facultyName && <span style={{ color: '#8a7fa0', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>· {p.facultyName}</span>}
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 600, color: '#421669', margin: '0 0 10px', lineHeight: 1.3 }}>
                    {p.name}
                  </h3>
                  {p.description && (
                    <p style={{ fontSize: 14, color: '#5a4b6b', lineHeight: 1.6, margin: '0 0 14px', flexGrow: 1 }}>
                      {p.description}
                    </p>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13, color: '#421669', borderTop: '1px solid #f0e8fa', paddingTop: 14 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={14} /> {p.duration}
                    </span>
                    {p.lastAccreditation && (
                      <span style={{ color: '#8a7fa0', fontSize: 12 }}>NCHE {p.lastAccreditation}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: '#421669', color: '#fff', padding: '64px 24px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(24px, 3vw, 36px)', margin: 0 }}>Ready to apply?</h2>
        <p style={{ fontSize: 16, marginTop: 12, opacity: 0.9 }}>Applications are open for January, May and August intakes.</p>
        <a
          href="/admissions/how-to-apply"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 24, padding: '14px 32px', background: '#fff', color: '#421669', borderRadius: 999, fontWeight: 600, textDecoration: 'none' }}
        >
          How to apply <ArrowRight size={16} />
        </a>
      </section>
    </div>
  );
}

