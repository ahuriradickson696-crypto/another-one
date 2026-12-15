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

const fmt = (h: number) => {
  const m = Math.floor(((h % 24) + 24) % 24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const PRESETS: [string, number][] = [['Sunrise', 6.6], ['Morning', 9], ['Midday', 12.8], ['Sunset', 18.7], ['Night', 21.5]];

/** "4D" tour of the campus at Nabweru: the real neighbourhood in 3D, moving through the day. three.js loads only here. */
export function Campus3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CampusScene | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [selected, setSelected] = useState<CampusBuildingId | null>(null);
  const [spinning, setSpinning] = useState(true);
  const [hours, setHours] = useState<number | null>(null);
  const [fast, setFast] = useState(false);
  const [moving, setMoving] = useState(true);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) { setStatus('unsupported'); return; }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) { setSpinning(false); setMoving(false); }
    let cancelled = false;
    import('@/lib/campus3d')
      .then(({ createCampusScene }) => {
        if (cancelled) return;
        sceneRef.current = createCampusScene(host, { reducedMotion, onSelect: (id) => setSelected(id), onClock: setHours });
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

  const ready = status === 'ready';
  const current = CAMPUS_BUILDINGS.find((b) => b.id === selected) ?? null;

  const toggleSpin = () => { const next = !spinning; setSpinning(next); sceneRef.current?.setAutoRotate(next); };
  const toggleFast = () => { const next = !fast; setFast(next); sceneRef.current?.setTimeSpeed(next ? 600 : 1); if (next && !moving) { setMoving(true); sceneRef.current?.setMoving(true); } };
  const toggleMoving = () => { const next = !moving; setMoving(next); sceneRef.current?.setMoving(next); };
  const jump = (h: number) => { sceneRef.current?.setTime(h); setHours(h); };

  return (
    <div className="page-content">
      <SubPageHero
        images={pageImages.about}
        eyebrow="Campus"
        title={<>Campus in <em>4D.</em></>}
        subtitle="Walk around the AVIU campus and the real streets of Nabweru in 3D, and watch the day go by: the sun moves, people walk to class, boda-bodas and taxis pass, and the lights come on at night."
        crumbs={[{ label: 'Home', path: '/' }, { label: 'About', path: '/about' }, { label: 'Campus', path: '/about/campus' }, { label: '4D tour', path: '/about/campus/3d' }]}
      />

      <section className="section-pad">
        <div className="campus3d-layout">
          <div className="campus3d-stage-wrap">
            <div
              ref={hostRef}
              className="campus3d-stage"
              role="application"
              aria-label="3D model of the campus and Nabweru. Use the list of places to choose a building; arrow keys move the view."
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
              {ready && hours !== null && <span className="campus3d-clock" aria-hidden="true">{fmt(hours)} · Kampala</span>}
            </div>

            <div className="campus3d-time" role="group" aria-label="Time of day">
              <label htmlFor="campus3d-hour" className="campus3d-time-label">
                Time of day <strong>{hours === null ? '--:--' : fmt(hours)}</strong>
              </label>
              <input
                id="campus3d-hour"
                type="range"
                min={0}
                max={23.99}
                step={0.05}
                value={hours ?? 12}
                disabled={!ready}
                aria-valuetext={hours === null ? undefined : `${fmt(hours)} Kampala time`}
                onChange={(e) => jump(Number(e.target.value))}
              />
              <div className="campus3d-presets">
                {PRESETS.map(([label, h]) => (
                  <button key={label} type="button" className="campus3d-chip" disabled={!ready} onClick={() => jump(h)}>{label}</button>
                ))}
                <button type="button" className="campus3d-chip" disabled={!ready} onClick={() => jump(new Date().getUTCHours() + 3 + new Date().getUTCMinutes() / 60)}>Now</button>
              </div>
            </div>

            <div className="campus3d-toolbar">
              <button type="button" className="btn btn-outline" onClick={() => setSelected(null)} disabled={!ready}>Whole campus</button>
              <button type="button" className="btn btn-outline" onClick={() => { setSelected(null); setSpinning(false); sceneRef.current?.setAutoRotate(false); sceneRef.current?.streetView(); }} disabled={!ready}>Street view at the gate</button>
              <button type="button" className="btn btn-outline" onClick={toggleFast} aria-pressed={fast} disabled={!ready}>{fast ? 'Real-time clock' : 'Fast-forward the day'}</button>
              <button type="button" className="btn btn-outline" onClick={toggleMoving} aria-pressed={!moving} disabled={!ready}>{moving ? 'Pause movement' : 'Play movement'}</button>
              <button type="button" className="btn btn-outline" onClick={toggleSpin} aria-pressed={spinning} disabled={!ready}>{spinning ? 'Stop rotating' : 'Rotate'}</button>
            </div>
            <p className="campus3d-note">
              The roads and houses around the campus are drawn from real map data of Nabweru South, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors<span className="sr-only"> (opens in a new tab)</span></a>.
              The campus is not on that map yet, so its position is approximate and its buildings show the facilities rather than a survey. Use the <a href="/map">campus map</a> for directions.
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
                <p>Choose a place in the list or click a building in the model. Drag to look around, scroll or pinch to zoom.</p>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
