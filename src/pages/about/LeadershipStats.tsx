import { Users, GraduationCap, BookOpen, Briefcase } from 'lucide-react';
import { StaffDirectory } from '@/components/StaffDirectory';
import { staffDirectory } from '@/data/staffDirectory';
import { SubPageHero } from '@/components/SubPageHero';

export function LeadershipStats() {
  return (
    <div className="page-content" style={{ background: '#f9f6fd', paddingBottom: '60px' }}>
      
      <SubPageHero
        eyebrow="Institutional data"
        title={<>Leadership & <em>institutional stats</em></>}
        subtitle="Data-driven insights into the academic structure of AVIU."
        crumbs={[{ label: 'Leadership & Governance', path: '/about/leadership' }, { label: 'Institutional stats', path: '/about/leadership-stats' }]}
      />

      <section style={{ maxWidth: '1200px', margin: '-40px auto 40px', padding: '0 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', position: 'relative', zIndex: 10 }}>
        <div style={{ background: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: '#f0e8fa', padding: '16px', borderRadius: '50%', color: '#421669' }}><Users size={28} /></div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#2b0e46' }}>{staffDirectory.length}</div>
            <div style={{ fontSize: '14px', color: '#8a7fa0', fontWeight: 600 }}>Total Staff Members</div>
          </div>
        </div>
        <div style={{ background: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: '#f0e8fa', padding: '16px', borderRadius: '50%', color: '#421669' }}><GraduationCap size={28} /></div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#2b0e46' }}>21</div>
            <div style={{ fontSize: '14px', color: '#8a7fa0', fontWeight: 600 }}>PhD Holders</div>
          </div>
        </div>
        <div style={{ background: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: '#f0e8fa', padding: '16px', borderRadius: '50%', color: '#421669' }}><BookOpen size={28} /></div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#2b0e46' }}>40+</div>
            <div style={{ fontSize: '14px', color: '#8a7fa0', fontWeight: 600 }}>Accredited Programmes</div>
          </div>
        </div>
        <div style={{ background: '#fff', padding: '24px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ background: '#f0e8fa', padding: '16px', borderRadius: '50%', color: '#421669' }}><Briefcase size={28} /></div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#2b0e46' }}>7</div>
            <div style={{ fontSize: '14px', color: '#8a7fa0', fontWeight: 600 }}>Faculties & Schools</div>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: '1200px', margin: '60px auto 0', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ color: '#2b0e46', fontSize: '32px', fontFamily: "'Playfair Display', serif", margin: 0 }}>Full Staff Directory</h2>
          <p style={{ color: '#8a7fa0', marginTop: 10 }}>Search for any of our {staffDirectory.length} staff members by name, role, or department.</p>
        </div>
        <StaffDirectory />
      </section>

    </div>
  );
}
