import { useState, useMemo } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { useApply } from '@/components/ApplyContext';
import { programmesData, SCHOOLS } from '@/data/programmes';
import { SubPageHero } from '@/components/SubPageHero';

const ALL = 'All';
const LEVELS = ['Masters', 'Postgraduate Diploma', 'Bachelor', 'Diploma', 'Certificate', 'HEC'];

export function SchoolProgrammes({ schoolId }: { schoolId: string }) {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState(ALL);
  const { openApply } = useApply();

  const school = SCHOOLS.find((s) => s.id === schoolId);
  const schoolProgrammes = useMemo(() => programmesData.filter((p) => p.school === schoolId), [schoolId]);

  const filtered = useMemo(() => {
    return schoolProgrammes.filter((p) => {
      const t = search.trim().toLowerCase();
      const mS = !t || p.name.toLowerCase().includes(t) || (p.description || '').toLowerCase().includes(t);
      const mL = level === ALL || p.level === level;
      return mS && mL;
    });
  }, [schoolProgrammes, search, level]);

  if (!school) {
    return (
      <>
        <SubPageHero
          eyebrow="Programmes"
          title={<>School <em>not found</em></>}
          subtitle="We could not find that school. Browse all of our programmes instead."
          crumbs={[{ label: 'Programmes', path: '/programmes' }, { label: 'School not found', path: '/programmes' }]}
        />
        <div style={{ padding: '60px 20px', textAlign: 'center' }}>
          <a className="button button-primary" href="/programmes">Back to all programmes</a>
        </div>
      </>
    );
  }

  return (
    <div style={{ background: '#f9f6fd', minHeight: '100vh', paddingBottom: '80px' }}>
      <SubPageHero
        eyebrow={`${schoolProgrammes.length} programmes`}
        title={school.name}
        subtitle={school.description}
        crumbs={[{ label: 'Programmes', path: '/programmes' }, { label: school.name, path: `/programmes/${school.id}` }]}
      />
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '36px 16px' }}>
        <div style={{ position: 'relative', maxWidth: '560px', margin: '0 auto 20px' }}>
          <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: '#8a7fa0' }} />
          <input type='text' placeholder={'Search ' + school.shortName + ' programmes...'} value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', padding: '12px 16px 12px 44px', borderRadius: '8px', border: '1px solid #e0d4ee', fontSize: '15px', outline: 'none', boxSizing: 'border-box' }} />
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '28px' }}>
          <button onClick={() => setLevel(ALL)} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #e0d4ee', cursor: 'pointer', fontSize: '12px', fontWeight: 600, background: level === ALL ? '#f0e8fa' : '#fff', color: '#421669' }}>All Levels</button>
          {LEVELS.map((l) => (<button key={l} onClick={() => setLevel(l)} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #e0d4ee', cursor: 'pointer', fontSize: '12px', fontWeight: 600, background: level === l ? '#f0e8fa' : '#fff', color: '#421669' }}>{l}</button>))}
        </div>
        <p style={{ textAlign: 'center', color: '#8a7fa0', marginBottom: '32px', fontSize: '14px' }}>Showing <strong style={{ color: '#421669' }}>{filtered.length}</strong> of {schoolProgrammes.length} programmes</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filtered.map((p) => (<article key={p.id} style={{ background: '#fff', borderRadius: '14px', padding: '22px', border: '1px solid #e0d4ee', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ background: '#421669', color: '#fff', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>{p.level}</span>
              {p.isNew && (<span style={{ background: '#fef3c7', color: '#92400e', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>NEW</span>)}
            </div>
            <h3 style={{ fontSize: '17px', color: '#2b0e46', margin: 0, lineHeight: 1.35, fontWeight: 700 }}><a href={`/programmes/${p.school}/${p.id}`} style={{ color: 'inherit' }}>{p.name}</a></h3>
            <p style={{ fontSize: '14px', color: '#5a4b6b', margin: 0, lineHeight: 1.6, flexGrow: 1 }}>{p.description || 'Programme details available on request.'}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #f0e8fa' }}>
              <span style={{ color: '#421669', fontSize: '13px', fontWeight: 700 }}>{p.duration}</span>
              <span style={{ color: '#8a7fa0', fontSize: '11px' }}>NCHE Accredited</span>
            </div>
            <a href={`/programmes/${p.school}/${p.id}`} style={{ textAlign: 'center', color: '#421669', fontWeight: 700, fontSize: '14px', padding: '10px 0' }}>Course details, entry &amp; fees</a>
            <button type='button' onClick={() => openApply(p.name)} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: '#421669', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 16px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', width: '100%' }}>Apply for this programme <ArrowRight size={16} /></button>
          </article>))}
        </div>
        {filtered.length === 0 && (<div style={{ textAlign: 'center', padding: '60px 20px', color: '#8a7fa0' }}><p style={{ fontSize: '18px' }}>No programmes match your filters.</p></div>)}
      </div>
    </div>
  );
}