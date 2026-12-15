import { useState } from 'react';
import { PlayCircle, ExternalLink } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';

/** AVIU's own videos on YouTube (same list as the home page video section). */
const videos = [
  { title: 'Academic excellence', id: 'cQWuuKjoh44', topic: 'Teaching & learning' },
  { title: 'Research & innovation', id: '-Z3M-jtCSDU', topic: 'Research' },
  { title: 'Student voices', id: 'AS6sHqFZek4', topic: 'Student life' },
  { title: 'Campus tour', id: 'aTqd3eX377U', topic: 'Campus' },
  { title: 'Campus highlights', id: 'XPQdBYI9vcU', topic: 'Campus' },
  { title: 'Student life', id: 'qqWsn74VlT0', topic: 'Student life' },
  { title: 'Graduation moments', id: 'gOdpEUC96vY', topic: 'Graduation' },
  { title: 'AVIU community', id: '7bcnZQhDfzM', topic: 'Community' },
];

export function Lectures() {
  const [playing, setPlaying] = useState(videos[0]);

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.research}
        eyebrow="Watch & listen"
        title={<>Lectures &amp; <em>Videos</em></>}
        subtitle="Talks, campus films and student stories from Avance International University, free for everyone to watch."
        crumbs={[{ label: 'Media', path: '/media' }, { label: 'Lectures & videos', path: '/lectures' }]}
      />
      <section className="section-pad">
        <div className="grid-2" style={{ gap: 28, alignItems: 'start' }}>
          <div>
            <div className="x-video">
              <iframe
                key={playing.id}
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(playing.id)}?rel=0`}
                title={playing.title}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                loading="lazy"
              />
            </div>
            <h2 className="x-card-title" style={{ fontSize: 22, margin: '14px 0 4px' }}>{playing.title}</h2>
            <p className="body-small">{playing.topic} · <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(playing.id)}`} target="_blank" rel="noopener noreferrer">Open on YouTube <ExternalLink size={12} aria-hidden="true" /></a></p>
          </div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }} aria-label="Videos">
            {videos.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => setPlaying(v)}
                  aria-pressed={v.id === playing.id}
                  className="info-card"
                  style={{ width: '100%', display: 'flex', gap: 12, alignItems: 'center', padding: 10, textAlign: 'left', cursor: 'pointer', minHeight: 44, borderColor: v.id === playing.id ? 'var(--purple-600)' : undefined }}
                >
                  <img src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt="" width={120} height={68} loading="lazy" style={{ borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                  <span>
                    <strong style={{ display: 'flex', gap: 6, alignItems: 'center' }}><PlayCircle size={16} aria-hidden="true" /> {v.title}</strong>
                    <span className="body-small">{v.topic}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="info-card" style={{ padding: 22, marginTop: 28 }}>
          <h3 className="x-card-title" style={{ marginTop: 0, fontSize: 18 }}>Course lectures</h3>
          <p className="body-small" style={{ margin: 0 }}>Recorded lectures for registered students are inside each course on <a href="/learn">AVIU Learn</a>. Public lectures and events are listed on the <a href="/events">events page</a>.</p>
        </div>
      </section>
    </div>
  );
}
