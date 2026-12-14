import { useEffect, useRef, useState } from 'react';
import { SubPageHero } from '@/components/SubPageHero';
import { pageImages } from '@/data/pageImages';
import { CAMPUS_BUILDINGS, type CampusBuildingId } from '@/data/campus3dBuildings';
import type { CampusScene } from '@/lib/campus3d';

type Status = 'loading' | 'ready' | 'unsupported';

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Interactive, illustrative 3D tour of the Nabweru campus. three.js is only downloaded on this page. */
export function Campus3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CampusScene | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [selected, setSelected] = useState<CampusBuildingId | null>(null);
  const [spinning, setSpinning] = useState(true);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) { setStatus('unsupported'); return; }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) setSpinning(false);
    let cancelled = false;
    import('@/lib/campus3d')
      .then(({ createCampusScene }) => {
        if (cancelled) return;
        sceneRef.current = createCampusScene(host, { reducedMotion, onSelect: (id) => setSelected(id) });
        setStatus('ready');
      })
      .catch(() => { if (!cancelled) setStatus('unsupported'); });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => { sceneRef.current?.focus(selected); }, [selected, status]);

  const toggleSpin = () => {
    const next = !spinning;
    setSpinning(next);
    sceneRef.current?.setAutoRotate(next);
  };

  const current = CAMPUS_BUILDINGS.find((b) => b.id === selected) ?? null;

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.about}
        eyebrow="Campus"
        title={<>3D campus <em>tour.</em></>}
        subtitle="Explore the AVIU campus at Nabweru in 3D. Drag to look around, scroll or pinch to zoom, and choose a building to learn what happens there."
        crumbs={[{ label: 'Home', path: '/' }, { label: 'About', path: '/about' }, { label: 'Campus', path: '/about/campus' }, { label: '3D tour', path: '/about/campus/3d' }]}
      />

      <section className="section-pad">
        <div className="campus3d-layout">
          <div className="campus3d-stage-wrap">
            <div
              ref={hostRef}
              className="campus3d-stage"
              role="application"
              aria-label="3D campus model. Use the list of places to choose a building; arrow keys move the view."
              // the canvas needs keyboard focus for the arrow keys to pan the view
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
            >
              {status === 'loading' && <p className="campus3d-overlay" role="status">Loading the 3D campus…</p>}
              {status === 'unsupported' && (
                <p className="campus3d-overlay">
                  Your browser can't show 3D graphics. You can still read about every place in the list, or see the <a href="/map">campus map</a>.
                </p>
              )}
            </div>
            <div className="campus3d-toolbar">
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)} disabled={status !== 'ready'}>
                Whole campus
              </button>
              <button type="button" className="btn btn-outline" onClick={toggleSpin} aria-pressed={spinning} disabled={status !== 'ready'}>
                {spinning ? 'Stop rotating' : 'Rotate'}
              </button>
            </div>
            <p className="campus3d-note">
              An illustrative model based on the facilities on campus. Buildings are not drawn to a survey, so use the <a href="/map">campus map</a> for directions.
            </p>
          </div>

          <aside className="campus3d-panel" aria-labelledby="campus3d-places">
            <h2 id="campus3d-places">Places on campus</h2>
            <ul className="campus3d-list">
              {CAMPUS_BUILDINGS.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    className="campus3d-place"
                    aria-pressed={selected === b.id}
                    onClick={() => setSelected(selected === b.id ? null : b.id)}
                  >
                    <span className="campus3d-swatch" style={{ background: b.accent ?? '#4e9a3a' }} aria-hidden="true" />
                    {b.name}
                  </button>
                </li>
              ))}
            </ul>
            <div className="campus3d-detail" aria-live="polite">
              {current ? (
                <>
                  <h3>{current.name}</h3>
                  <p>{current.description}</p>
                  {current.link && <a className="btn btn-primary" href={current.link.path}>{current.link.label}</a>}
                </>
              ) : (
                <p>Choose a place in the list or click a building in the model.</p>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
