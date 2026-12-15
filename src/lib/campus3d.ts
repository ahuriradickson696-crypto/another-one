/**
 * "4D" campus: a 3D model of Nabweru that also moves through time.
 *
 * - The neighbourhood is real: every road and house outline comes from OpenStreetMap
 *   (public/data/nabweru-osm.json, © OpenStreetMap contributors, ODbL), in metres around Nabweru South.
 * - The AVIU compound is not on OpenStreetMap; it stands at an estimated position (COMPOUND) and its
 *   buildings are an illustrative layout of the facilities the university lists.
 * - Time: the sun follows its real path over Kampala for today's date, the sky, light and shadows
 *   change with it, and at night windows, street lamps and headlights come on.
 * - Life: students and residents walk the paths and roads; boda-bodas, cars and taxis drive on the left.
 *
 * Only src/pages/about/Campus3D.tsx loads this file, on demand.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CAMPUS_BUILDINGS,
  COMPOUND,
  BRAND_PURPLE as BRAND,
  type CampusBuilding,
  type CampusBuildingId,
} from '@/data/campus3dBuildings';

export type { CampusBuildingId };

export type CampusScene = {
  focus: (id: CampusBuildingId | null) => void;
  streetView: () => void;
  setAutoRotate: (on: boolean) => void;
  /** hour of the day, 0–24, Kampala time */
  setTime: (hours: number) => void;
  /** simulated seconds per real second (1 = real time) */
  setTimeSpeed: (speed: number) => void;
  setMoving: (on: boolean) => void;
  dispose: () => void;
};

type Options = {
  onSelect: (id: CampusBuildingId | null) => void;
  /** called a few times a second with the simulated hour (0–24) */
  onClock?: (hours: number) => void;
  reducedMotion: boolean;
};

type OsmData = {
  buildings: { p: number[]; l?: number; t?: string; n?: string }[];
  roads: { p: number[]; t: string; n?: string; s?: string }[];
};

const GOLD = '#c9a14a';
const FLOOR_H = 3.4;
const KAMPALA_LAT = 0.3557;
/** Solar noon in East Africa Time at Nabweru (32.54° E, UTC+3) is about 12:45–12:55 through the year. */
const SOLAR_NOON = 12.8;
/** world-space size of the window texture: 4 tiles of 3 m */
const TILE_SPAN = 12;

/** Current time of day in Kampala (EAT, UTC+3), as hours. */
export function kampalaHours(d = new Date()) {
  return (d.getUTCHours() + 3 + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600) % 24;
}

/* ------------------------------------------------------------------ helpers ----------------- */

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A polyline (flat x,z list) with cumulative lengths, for things that move along it. */
type Path = { pts: number[]; cum: number[]; len: number; kind: string };
function makePath(pts: number[], kind: string): Path {
  const cum = [0];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  return { pts, cum, len: cum[cum.length - 1], kind };
}
/** position and unit direction at distance s along a path */
function sample(p: Path, s: number, out: { x: number; z: number; dx: number; dz: number }) {
  s = Math.max(0, Math.min(p.len, s));
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < s) i++;
  const a = (i - 1) * 2, seg = p.cum[i] - p.cum[i - 1] || 1, k = (s - p.cum[i - 1]) / seg;
  const dx = p.pts[a + 2] - p.pts[a], dz = p.pts[a + 3] - p.pts[a + 1], L = Math.hypot(dx, dz) || 1;
  out.x = p.pts[a] + dx * k;
  out.z = p.pts[a + 1] + dz * k;
  out.dx = dx / L;
  out.dz = dz / L;
}

/** Flat strip along a polyline: roads, lane markings, paths. u runs along the length in metres. */
function ribbon(pts: number[], width: number, y: number) {
  const n = pts.length / 2, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const x = pts[i * 2], z = pts[i * 2 + 1];
    const px = i > 0 ? pts[i * 2 - 2] : x, pz = i > 0 ? pts[i * 2 - 1] : z;
    const nx = i < n - 1 ? pts[i * 2 + 2] : x, nz = i < n - 1 ? pts[i * 2 + 3] : z;
    if (i > 0) dist += Math.hypot(x - px, z - pz);
    // average direction of the two segments meeting here, with a capped mitre
    let d1x = x - px, d1z = z - pz, d2x = nx - x, d2z = nz - z;
    const l1 = Math.hypot(d1x, d1z) || 1, l2 = Math.hypot(d2x, d2z) || 1;
    d1x /= l1; d1z /= l1; d2x /= l2; d2z /= l2;
    if (i === 0) { d1x = d2x; d1z = d2z; }
    if (i === n - 1) { d2x = d1x; d2z = d1z; }
    let tx = d1x + d2x, tz = d1z + d2z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const miter = Math.min(2, 1 / Math.max(0.35, tx * d2x + tz * d2z));
    const ox = tz * (width / 2) * miter, oz = -tx * (width / 2) * miter;
    pos.push(x + ox, y, z + oz, x - ox, y, z - oz);
    uv.push(dist, 0, dist, 1);
    if (i < n - 1) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ textures ---------------- */

/**
 * 4 × 4 tiles of 3 m × 3 m wall, each with one window, so neighbouring windows differ (some lit at night).
 * The bottom-left tile (uv 0–0.25) is plain: roofs and caps sample it.
 */
function wallTiles(lit: boolean, seed: number) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g) => {
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      const x0 = tx * 128, y0 = ty * 128;
      g.fillStyle = lit ? '#000000' : '#ffffff';
      g.fillRect(x0, y0, 128, 128);
      if (tx === 0 && ty === 3) continue;
      const on = r() < 0.55;
      if (lit) {
        if (!on) continue;
        g.fillStyle = r() < 0.7 ? '#ffcf7a' : '#dfeaff';
        g.fillRect(x0 + 38, y0 + 34, 52, 50);
      } else {
        g.fillStyle = '#5b4a3c';
        g.fillRect(x0 + 34, y0 + 30, 60, 58);  // frame
        g.fillStyle = '#26323d';
        g.fillRect(x0 + 38, y0 + 34, 52, 50);  // glass
        g.fillStyle = 'rgba(160, 200, 230, .35)';
        g.fillRect(x0 + 38, y0 + 34, 52, 14);
        g.fillStyle = '#c9bca8';
        g.fillRect(x0 + 32, y0 + 88, 64, 6);   // sill
        g.fillStyle = 'rgba(110, 60, 35, .22)';
        g.fillRect(x0, y0 + 116, 128, 12);     // red-earth splash at the foot of the wall
      }
    }
  });
}
const PLAIN_UV = 0.4; // in metres; / TILE_SPAN lands inside the plain tile

function signTexture(text: string, accent: string) {
  const t = canvasTexture(512, 96, (g) => {
    g.fillStyle = accent;
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = GOLD;
    g.fillRect(0, 86, 512, 10);
    g.fillStyle = '#ffffff';
    g.font = '600 40px Inter, Segoe UI, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text.toUpperCase(), 256, 46, 490);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function noiseTexture(base: string, specks: [string, number][], seed: number, n: number, size = 512) {
  const r = rng(seed);
  return canvasTexture(size, size, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < n; i++) {
      const v = r();
      let acc = 0;
      const pick = specks.find(([, p]) => (acc += p) >= v) ?? specks[0];
      g.fillStyle = pick[0];
      const s = 1 + r() * (size / 60);
      g.fillRect(r() * size, r() * size, s, s);
    }
  });
}

function asphaltTexture() {
  const t = noiseTexture('#3c3d40', [['rgba(0,0,0,.25)', 0.5], ['rgba(255,255,255,.08)', 0.5]], 13, 5000, 256);
  const c = t.image as HTMLCanvasElement;
  const g = c.getContext('2d');
  if (g) {
    // worn red-earth edges, as on most Kampala roads
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(165, 96, 58, .9)');
    grad.addColorStop(0.08, 'rgba(165, 96, 58, 0)');
    grad.addColorStop(0.92, 'rgba(165, 96, 58, 0)');
    grad.addColorStop(1, 'rgba(165, 96, 58, .9)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  }
  t.needsUpdate = true;
  return t;
}

function dashTexture() {
  return canvasTexture(64, 8, (g) => {
    g.clearRect(0, 0, 64, 8);
    g.fillStyle = '#f2f0e6';
    g.fillRect(0, 0, 32, 8);
  });
}

/* ------------------------------------------------------------------ scene ------------------- */

export function createCampusScene(host: HTMLElement, opts: Options): CampusScene {
  const width = () => Math.max(1, host.clientWidth);
  const height = () => Math.max(1, host.clientHeight);
  const CX = COMPOUND.x, CZ = COMPOUND.z;
  const toWorld = (x: number, z: number) => new THREE.Vector3(CX + x, 0, CZ + z);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(width(), height());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.setSize(width(), height());
  labels.domElement.className = 'campus3d-labels';
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#c9dcea', 450, 1400);

  const camera = new THREE.PerspectiveCamera(45, width() / height(), 0.5, 9000);
  const HOME_TARGET = new THREE.Vector3(CX, 0, CZ);
  const HOME_POS = new THREE.Vector3(CX + 190, 150, CZ + 210);
  camera.position.copy(HOME_POS);

  const controls = new OrbitControls(camera, labels.domElement);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 4;
  controls.maxDistance = 1100;
  controls.autoRotate = !opts.reducedMotion;
  controls.autoRotateSpeed = 0.25;
  // arrow keys pan only while the 3D view has keyboard focus, so page scrolling still works
  controls.listenToKeyEvents(host);
  controls.keyPanSpeed = 18;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(o: T) => { disposables.push(o); return o; };

  /* ---------------------------------------------------------- sky, sun, stars -------------- */
  const sky = new Sky();
  sky.scale.setScalar(8000);
  const su = sky.material.uniforms;
  su.turbidity.value = 9;
  su.rayleigh.value = 1.6;
  su.mieCoefficient.value = 0.006;
  su.mieDirectionalG.value = 0.8;
  scene.add(sky);

  const starGeo = track(new THREE.BufferGeometry());
  {
    const r = rng(99), p: number[] = [];
    for (let i = 0; i < 2500; i++) {
      const u = r(), th = r() * Math.PI * 2, rr = Math.sqrt(1 - u * u);
      if (u < 0.03) continue; // above the horizon only
      p.push(rr * Math.cos(th) * 7000, u * 7000, rr * Math.sin(th) * 7000);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }
  const starMat = track(new THREE.PointsMaterial({ color: '#ffffff', size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(new THREE.Points(starGeo, starMat));

  const hemi = new THREE.HemisphereLight('#dfefff', '#5f6b3a', 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3df', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -240, right: 240, top: 240, bottom: -240, near: 10, far: 1400 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight('#9fb4ff', 0);
  moon.position.set(-300, 500, 200);
  scene.add(moon);

  const dayOfYear = (() => { const n = new Date(); return Math.floor((Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()) - Date.UTC(n.getUTCFullYear(), 0, 0)) / 864e5); })();
  const decl = THREE.MathUtils.degToRad(-23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10)));
  const lat = THREE.MathUtils.degToRad(KAMPALA_LAT);
  const sunDir = new THREE.Vector3();
  /** unit vector to the sun (x = east, y = up, z = south) at an hour of the day */
  const sunVector = (hours: number) => {
    const H = THREE.MathUtils.degToRad((hours - SOLAR_NOON) * 15);
    const east = -Math.cos(decl) * Math.sin(H);
    const up = Math.cos(decl) * Math.cos(H) * Math.cos(lat) + Math.sin(decl) * Math.sin(lat);
    const north = Math.sin(decl) * Math.cos(lat) - Math.cos(decl) * Math.cos(H) * Math.sin(lat);
    return sunDir.set(east, up, -north).normalize();
  };

  /* ---------------------------------------------------------- ground & shared materials ---- */
  const groundTex = track(noiseTexture('#6a8f3c', [['rgba(150, 90, 50, .22)', 0.25], ['rgba(70, 110, 40, .35)', 0.35], ['rgba(140, 170, 80, .25)', 0.4]], 7, 9000));
  groundTex.repeat.set(220, 220);
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(4000, 4000)), track(new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const wallTex = track(wallTiles(false, 3));
  const litTex = track(wallTiles(true, 3));
  wallTex.repeat.set(1 / TILE_SPAN, 1 / TILE_SPAN);
  litTex.repeat.set(1 / TILE_SPAN, 1 / TILE_SPAN);
  /** materials whose emissive glow follows the night */
  const nightMats: THREE.MeshStandardMaterial[] = [];
  const houseMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, map: wallTex, emissiveMap: litTex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.88 }));
  nightMats.push(houseMat);

  /** Give box/extrude walls uv in metres (along the wall, up the wall) and caps the plain tile. */
  const metreUVs = (g: THREE.BufferGeometry, yBase = 0) => {
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(nor.getY(i)) > 0.5) { uv.setXY(i, PLAIN_UV, PLAIN_UV); continue; }
      const along = Math.abs(nor.getX(i)) > Math.abs(nor.getZ(i)) ? pos.getZ(i) : pos.getX(i);
      uv.setXY(i, along + 600, pos.getY(i) - yBase);
    }
    uv.needsUpdate = true;
  };

  /* ---------------------------------------------------------- campus compound -------------- */
  const pickables: THREE.Object3D[] = [];
  const byId = new Map<CampusBuildingId, THREE.Group>();
  const labelEls = new Map<CampusBuildingId, HTMLButtonElement>();
  const campusRoot = new THREE.Group();
  campusRoot.position.set(CX, 0, CZ);
  scene.add(campusRoot);

  const flatOn = (parent: THREE.Object3D, w: number, d: number, x: number, z: number, m: THREE.Material, y: number) => {
    const p = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    p.receiveShadow = true;
    parent.add(p);
    return p;
  };
  const paving = track(new THREE.MeshStandardMaterial({ color: '#cfc6b6', roughness: 0.95 }));
  const lawn = track(new THREE.MeshStandardMaterial({ color: '#5f9a3a', roughness: 1 }));
  flatOn(campusRoot, COMPOUND.w, COMPOUND.d, 0, 0, lawn, 0.04);
  flatOn(campusRoot, 42, 42, 30, 0, paving, 0.08);       // central square
  flatOn(campusRoot, 54, 6, 62, 0, paving, 0.081);       // gate to square
  flatOn(campusRoot, 6, 28, 30, -33, paving, 0.081);     // to lecture halls
  flatOn(campusRoot, 4, 18, -2, 0, paving, 0.082);       // to administration
  flatOn(campusRoot, 60, 5, 0, 26, paving, 0.081);       // south walk
  flatOn(campusRoot, 5, 30, 50, -34, paving, 0.082);     // to innovation centre
  flatOn(campusRoot, 80, 5, -30, -28, paving, 0.081);    // north walk to computer labs
  flatOn(campusRoot, 22, 14, 74, -20, track(new THREE.MeshStandardMaterial({ color: '#77777a', roughness: 0.9 })), 0.085); // car park

  // perimeter wall with the gate gap on the east side
  const wallMat = track(new THREE.MeshStandardMaterial({ color: '#e9e0cf', roughness: 0.9 }));
  const capMat = track(new THREE.MeshStandardMaterial({ color: BRAND, roughness: 0.7 }));
  const wallPiece = (len: number, x: number, z: number, along: 'x' | 'z') => {
    const g = new THREE.Mesh(track(new THREE.BoxGeometry(along === 'x' ? len : 0.35, 2.4, along === 'x' ? 0.35 : len)), wallMat);
    g.position.set(x, 1.2, z);
    g.castShadow = g.receiveShadow = true;
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(along === 'x' ? len : 0.5, 0.18, along === 'x' ? 0.5 : len)), capMat);
    cap.position.set(x, 2.48, z);
    campusRoot.add(g, cap);
  };
  const hw = COMPOUND.w / 2, hd = COMPOUND.d / 2, gateHalf = 8;
  wallPiece(COMPOUND.w, 0, -hd, 'x');
  wallPiece(COMPOUND.w, 0, hd, 'x');
  wallPiece(COMPOUND.d, -hw, 0, 'z');
  wallPiece(hd - gateHalf, hw, -(hd + gateHalf) / 2, 'z');
  wallPiece(hd - gateHalf, hw, (hd + gateHalf) / 2, 'z');

  const addLabel = (b: CampusBuilding, group: THREE.Group, y: number) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'campus3d-label';
    el.textContent = b.name;
    el.addEventListener('click', (e) => { e.stopPropagation(); opts.onSelect(b.id); });
    labelEls.set(b.id, el);
    const obj = new CSS2DObject(el);
    obj.position.set(0, y, 0);
    group.add(obj);
  };

  function buildFacility(group: THREE.Group, b: CampusBuilding) {
    const h = b.floors * FLOOR_H;
    const accent = b.accent ?? BRAND;
    const geo = track(new THREE.BoxGeometry(b.w, h, b.d));
    geo.translate(0, h / 2, 0);
    metreUVs(geo);
    const m = track(new THREE.MeshStandardMaterial({ color: '#f1ebe0', map: wallTex, emissiveMap: litTex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85 }));
    nightMats.push(m);
    const body = new THREE.Mesh(geo, m);
    body.castShadow = body.receiveShadow = true;
    body.userData.id = b.id;
    group.add(body);
    pickables.push(body);

    const bandMat = track(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 }));
    for (let f = 1; f <= b.floors; f++) {
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 0.3, 0.35, b.d + 0.3)), bandMat);
      band.position.y = f * FLOOR_H - 0.2;
      band.castShadow = true;
      group.add(band);
    }
    // hipped iron-sheet roof
    const roof = new THREE.Mesh(track(new THREE.CylinderGeometry(0, 1, 1, 4, 1)), track(new THREE.MeshStandardMaterial({ color: '#8a4630', roughness: 0.55, metalness: 0.3 })));
    roof.scale.set((b.w / 2) * 1.48, 3.2, (b.d / 2) * 1.48);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 1.6;
    roof.castShadow = true;
    roof.userData.id = b.id;
    group.add(roof);
    pickables.push(roof);

    // the entrance faces the central square
    const tx = 30 - b.x, tz = 0 - b.z;
    const faceX = Math.abs(tx) / b.w > Math.abs(tz) / b.d;
    const sx = faceX ? Math.sign(tx) : 0, sz = faceX ? 0 : Math.sign(tz);
    const half = faceX ? b.w / 2 : b.d / 2;
    const yaw = Math.atan2(sx, sz);
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(Math.min((faceX ? b.d : b.w) * 0.8, 22), 3.2)), track(new THREE.MeshBasicMaterial({ map: track(signTexture(b.name, accent)), toneMapped: false })));
    sign.position.set(sx * (half + 0.25), FLOOR_H + 1.1, sz * (half + 0.25));
    sign.rotation.y = yaw;
    group.add(sign);
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(faceX ? 4 : 9, 0.4, faceX ? 9 : 4)), bandMat);
    canopy.position.set(sx * (half + 2), 3, sz * (half + 2));
    canopy.castShadow = true;
    group.add(canopy);
    const door = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 2.6)), track(new THREE.MeshStandardMaterial({ color: '#3a2a20' })));
    door.position.set(sx * (half + 0.05), 1.3, sz * (half + 0.05));
    door.rotation.y = yaw;
    group.add(door);

    addLabel(b, group, h + 7);
  }

  function buildSports(group: THREE.Group, b: CampusBuilding) {
    const trackMesh = flatOn(group, b.w, b.d, 0, 0, track(new THREE.MeshStandardMaterial({ color: '#a8432f', roughness: 0.95 })), 0.1);
    trackMesh.userData.id = b.id;
    pickables.push(trackMesh);
    const pitch = flatOn(group, b.w - 8, b.d - 22, 0, -5, track(new THREE.MeshStandardMaterial({ color: '#4f9a35', roughness: 1 })), 0.13);
    pitch.userData.id = b.id;
    pickables.push(pitch);
    const lineMat = track(new THREE.MeshBasicMaterial({ color: '#f4f4f0' }));
    const line = (w: number, d: number, x: number, z: number) => flatOn(group, w, d, x, z, lineMat, 0.16);
    const pw = b.w - 12, pd = b.d - 26;
    line(pw, 0.2, 0, -5 - pd / 2); line(pw, 0.2, 0, -5 + pd / 2);
    line(0.2, pd, -pw / 2, -5); line(0.2, pd, pw / 2, -5);
    line(pw, 0.2, 0, -5);
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(4.6, 4.8, 40)), lineMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.16, -5);
    group.add(ring);
    const white = track(new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    for (const side of [-1, 1]) {
      for (const xx of [-3.6, 3.6]) {
        const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 8)), white);
        p.position.set(xx, 1.22, -5 + side * (pd / 2));
        p.castShadow = true;
        group.add(p);
      }
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 7.3, 8)), white);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 2.44, -5 + side * (pd / 2));
      group.add(bar);
    }
    // volleyball court at the south end
    flatOn(group, 18, 9, 0, b.d / 2 - 8, track(new THREE.MeshStandardMaterial({ color: '#c8834e' })), 0.17);
    const net = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), track(new THREE.MeshStandardMaterial({ color: '#f0f0f0', transparent: true, opacity: 0.7, side: THREE.DoubleSide })));
    net.scale.set(9.5, 1, 1);
    net.rotation.y = Math.PI / 2;
    net.position.set(0, 2, b.d / 2 - 8);
    group.add(net);
    addLabel(b, group, 8);
  }

  function buildGate(group: THREE.Group, b: CampusBuilding) {
    const pillarMat = track(new THREE.MeshStandardMaterial({ color: '#efe7da' }));
    const lampMat = track(new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffd890', emissiveIntensity: 0 }));
    nightMats.push(lampMat);
    for (const z of [-gateHalf - 0.9, gateHalf + 0.9]) {
      const p = new THREE.Mesh(track(new THREE.BoxGeometry(2, 6, 2)), pillarMat);
      p.position.set(0, 3, z);
      p.castShadow = true;
      p.userData.id = 'gate';
      group.add(p);
      pickables.push(p);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 16, 8)), lampMat);
      lamp.position.set(0, 6.5, z);
      group.add(lamp);
    }
    const st = track(signTexture('Avance International University', BRAND));
    const face = track(new THREE.MeshBasicMaterial({ map: st, toneMapped: false }));
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(1, 2.2, 2 * gateHalf + 3.8)), [face, face, capMat, capMat, capMat, capMat]);
    beam.position.y = 7.2;
    beam.userData.id = 'gate';
    group.add(beam);
    pickables.push(beam);
    addLabel(b, group, 12);
  }

  for (const b of CAMPUS_BUILDINGS) {
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.z);
    campusRoot.add(group);
    byId.set(b.id, group);
    if (b.floors > 0) buildFacility(group, b);
    else if (b.id === 'sports') buildSports(group, b);
    else if (b.id === 'gate') buildGate(group, b);
  }

  // flagpoles on the square: Uganda and AVIU
  const flags: THREE.Mesh[] = [];
  ([[22, ['#000000', '#fcdc04', '#d90000', '#000000', '#fcdc04', '#d90000']], [38, [BRAND, BRAND, GOLD, BRAND, BRAND]]] as const).forEach(([x, stripes]) => {
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 10, 8)), track(new THREE.MeshStandardMaterial({ color: '#dddddd', metalness: 0.6, roughness: 0.3 })));
    pole.position.set(x, 5, 18);
    pole.castShadow = true;
    campusRoot.add(pole);
    const t = track(canvasTexture(96, 64, (g) => { stripes.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * 64) / stripes.length, 96, 64 / stripes.length + 1); }); }));
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const fg = track(new THREE.PlaneGeometry(3, 2, 10, 1));
    fg.translate(1.5, 0, 0);
    const flag = new THREE.Mesh(fg, track(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })));
    flag.position.set(x, 8.8, 18);
    flag.castShadow = true;
    campusRoot.add(flag);
    flags.push(flag);
  });

  /* ---------------------------------------------------------- the real neighbourhood -------- */
  const insideCompound = (x: number, z: number, margin = 6) =>
    Math.abs(x - CX) < COMPOUND.w / 2 + margin && Math.abs(z - CZ) < COMPOUND.d / 2 + margin;

  // occupancy grid (2 m cells) so trees do not grow through houses or roads
  const GRID = 2, GN = 600, occ = new Uint8Array(GN * GN);
  const cell = (x: number, z: number) => {
    const i = Math.floor(x / GRID + GN / 2), j = Math.floor(z / GRID + GN / 2);
    return i > 0 && j > 0 && i < GN - 1 && j < GN - 1 ? j * GN + i : -1;
  };
  const mark = (x: number, z: number) => { const c = cell(x, z); if (c >= 0) occ[c] = 1; };
  const free = (x: number, z: number) => {
    const c = cell(x, z);
    return c >= 0 && !occ[c] && !occ[c + 1] && !occ[c - 1] && !occ[c + GN] && !occ[c - GN];
  };
  // keep the compound's buildings and square clear
  for (const b of CAMPUS_BUILDINGS) for (let x = -b.w / 2 - 3; x <= b.w / 2 + 3; x += 2) for (let z = -b.d / 2 - 3; z <= b.d / 2 + 3; z += 2) mark(CX + b.x + x, CZ + b.z + z);
  for (let x = -10; x <= 90; x += 2) for (let z = -24; z <= 24; z += 2) mark(CX + x, CZ + z);
  for (let x = -60; x <= 50; x += 2) for (let z = -31; z <= -25; z += 2) mark(CX + x, CZ + z);
  for (let x = -30; x <= 30; x += 2) for (let z = 23; z <= 29; z += 2) mark(CX + x, CZ + z);

  const roadPaths: Path[] = [];
  const roadLabels: CSS2DObject[] = [];
  const streetLampSpots: { x: number; z: number }[] = [];
  const campusLights: THREE.PointLight[] = [];

  function buildNeighbourhood(data: OsmData) {
    /* roads */
    const asphaltGeos: THREE.BufferGeometry[] = [], murramGeos: THREE.BufferGeometry[] = [], footGeos: THREE.BufferGeometry[] = [], dashGeos: THREE.BufferGeometry[] = [];
    const widthOf: Record<string, number> = { trunk: 12, primary: 11, secondary: 10, tertiary: 8, unclassified: 6, residential: 5.5, service: 3.6, track: 3, living_street: 5 };
    const at = { x: 0, z: 0, dx: 0, dz: 0 };
    for (const r of data.roads) {
      const w = widthOf[r.t];
      if (!w) { footGeos.push(ribbon(r.p, 1.6, 0.06)); continue; }
      const paved = r.s ? /asphalt|paved|concrete/.test(r.s) : ['trunk', 'primary', 'secondary', 'tertiary'].includes(r.t);
      (paved ? asphaltGeos : murramGeos).push(ribbon(r.p, w, paved ? 0.07 : 0.06));
      if (paved) dashGeos.push(ribbon(r.p, 0.18, 0.09));
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const x1 = r.p[i], z1 = r.p[i + 1], x2 = r.p[i + 2], z2 = r.p[i + 3], L = Math.hypot(x2 - x1, z2 - z1) || 1;
        const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
        for (let k = 0; k <= L; k += 1.5) for (let o = -w / 2 - 1; o <= w / 2 + 1; o += 1.5) mark(x1 + ((x2 - x1) * k) / L + nx * o, z1 + ((z2 - z1) * k) / L + nz * o);
      }
      const path = makePath(r.p, r.t);
      roadPaths.push(path);
      if (paved) for (let s = 15, n = 0; s < path.len; s += 38, n++) {
        sample(path, s, at);
        const side = (n % 2 ? 1 : -1) * (w / 2 + 1);
        streetLampSpots.push({ x: at.x + at.dz * side, z: at.z - at.dx * side });
      }
      if (r.n && path.len > 120) {
        sample(path, path.len / 2, at);
        const el = document.createElement('span');
        el.className = 'campus3d-road';
        el.textContent = r.n;
        const o = new CSS2DObject(el);
        o.position.set(at.x, 3, at.z);
        scene.add(o);
        roadLabels.push(o);
      }
    }
    const asphaltTex = track(asphaltTexture()); asphaltTex.repeat.set(1 / 12, 1);
    const murTex = track(noiseTexture('#a5603a', [['rgba(120, 60, 30, .35)', 0.5], ['rgba(200, 140, 90, .3)', 0.5]], 11, 4000, 256)); murTex.repeat.set(1 / 8, 1);
    const dash = track(dashTexture()); dash.repeat.set(1 / 6, 1);
    const addMerged = (geos: THREE.BufferGeometry[], mat: THREE.Material, factor: number) => {
      if (!geos.length) return;
      const g = track(mergeGeometries(geos));
      geos.forEach((x) => x.dispose());
      Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: factor, polygonOffsetUnits: factor });
      const m = new THREE.Mesh(g, track(mat));
      m.receiveShadow = true;
      scene.add(m);
    };
    addMerged(footGeos, new THREE.MeshStandardMaterial({ color: '#b07a52', roughness: 1 }), -1);
    addMerged(murramGeos, new THREE.MeshStandardMaterial({ map: murTex, roughness: 1 }), -1);
    addMerged(asphaltGeos, new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 }), -2);
    addMerged(dashGeos, new THREE.MeshStandardMaterial({ map: dash, transparent: true, roughness: 0.8 }), -3);

    /* houses: every footprint from the map, extruded, with iron-sheet roofs */
    const r = rng(20261214);
    const wallColors = ['#ece2cf', '#f1ece2', '#e8d6a5', '#e2b88c', '#e3c4b4', '#cbd5da', '#b5653f', '#a95a39', '#efe4c8', '#d9d2c0'].map((c) => new THREE.Color(c));
    const roofColors = ['#8c4a2e', '#9e3c2b', '#9aa1a4', '#adb3b6', '#3e5f8a', '#3f6b4a', '#6d2d2d', '#7d7f80'].map((c) => new THREE.Color(c));
    const concrete = new THREE.Color('#9b9a95');
    const parts: THREE.BufferGeometry[] = [];
    const paint = (g: THREE.BufferGeometry, wall: THREE.Color, top: THREE.Color) => {
      const nor = g.getAttribute('normal'), n = nor.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const c = nor.getY(i) > 0.5 ? top : wall;
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    };
    for (const b of data.buildings) {
      const n = b.p.length / 2;
      let cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { cx += b.p[i * 2]; cz += b.p[i * 2 + 1]; }
      cx /= n; cz /= n;
      if (insideCompound(cx, cz, 2) || Math.hypot(cx, cz) > 560) continue;
      let area = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += b.p[i * 2] * b.p[j * 2 + 1] - b.p[j * 2] * b.p[i * 2 + 1]; }
      area = Math.abs(area) / 2;
      if (area < 4) continue;
      const big = area > 220;
      const roll = r();
      const levels = b.l ?? (big ? (roll < 0.5 ? 2 : roll < 0.8 ? 1 : 3) : roll < 0.86 ? 1 : roll < 0.98 ? 2 : 3);
      const h = levels * 3 + 0.2 + r() * 0.6;
      const shape = new THREE.Shape();
      for (let i = 0; i < n; i++) {
        const x = b.p[i * 2], y = -b.p[i * 2 + 1];
        if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
      }
      const side = Math.sqrt(area);
      for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) mark(cx + (gx * side) / 4, cz + (gz * side) / 4);
      const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      metreUVs(g);
      const wall = wallColors[Math.floor(r() * wallColors.length)];
      const roof = roofColors[Math.floor(r() * roofColors.length)];
      const pitched = n === 4 && levels <= 2 && r() < 0.9;
      paint(g, wall, pitched ? wall : concrete);
      parts.push(g);
      if (pitched) parts.push(gableRoof(b.p, cx, cz, h, wall, roof));
    }
    // merge in chunks so one huge buffer does not stall phones
    for (let i = 0; i < parts.length; i += 700) {
      const chunk = parts.slice(i, i + 700);
      const g = track(mergeGeometries(chunk));
      chunk.forEach((x) => x.dispose());
      const m = new THREE.Mesh(g, houseMat);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }

  /** Gable roof over a four-cornered footprint, ridge along the longer side, iron-sheet colour. */
  function gableRoof(p: number[], cx: number, cz: number, h: number, wall: THREE.Color, roof: THREE.Color) {
    const P = [0, 1, 2, 3].map((i) => new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
    const e0 = P[1].distanceTo(P[0]), e1 = P[2].distanceTo(P[1]);
    // a0-a1 and b0-b1 are the two long eaves; the ridge joins the middles of the short ends
    const [a0, a1, b0, b1] = e0 >= e1 ? [P[0], P[1], P[3], P[2]] : [P[1], P[2], P[0], P[3]];
    const cen = new THREE.Vector2(cx, cz);
    const grow = (q: THREE.Vector2) => q.clone().sub(cen).multiplyScalar(1 + 0.45 / Math.max(1, q.distanceTo(cen))).add(cen);
    const m0 = grow(a0.clone().add(b0).multiplyScalar(0.5)), m1 = grow(a1.clone().add(b1).multiplyScalar(0.5));
    const A0 = grow(a0), A1 = grow(a1), B0 = grow(b0), B1 = grow(b1);
    const top = h + 1.1 + Math.min(1.4, Math.min(e0, e1) * 0.12);
    const v = (q: THREE.Vector2, y: number) => [q.x, y, q.y];
    const faces = [
      [A0, h, A1, h, m1, top], [A0, h, m1, top, m0, top],   // slope A
      [B1, h, B0, h, m0, top], [B1, h, m0, top, m1, top],   // slope B
      [A0, h, m0, top, B0, h], [A1, h, B1, h, m1, top],     // gable ends
    ] as const;
    const pos: number[] = [];
    for (const f of faces) {
      let tri = [...v(f[0], f[1]), ...v(f[2], f[3]), ...v(f[4], f[5])];
      // footprints come in either winding: flip any face whose normal points inwards or down
      const ax = tri[3] - tri[0], ay = tri[4] - tri[1], az = tri[5] - tri[2], bx = tri[6] - tri[0], by = tri[7] - tri[1], bz = tri[8] - tri[2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const fx = (tri[0] + tri[3] + tri[6]) / 3 - cx, fz = (tri[2] + tri[5] + tri[8]) / 3 - cz;
      if (nx * fx + nz * fz + ny * 0.05 < 0) tri = [...tri.slice(0, 3), ...tri.slice(6, 9), ...tri.slice(3, 6)];
      pos.push(...tri);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(PLAIN_UV), 2));
    g.computeVertexNormals();
    const col = new Float32Array(pos.length);
    for (let i = 0; i < pos.length / 3; i++) {
      const c = i >= 12 ? wall : roof;
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }

  /* ---------------------------------------------------------- trees ------------------------ */
  function buildTrees() {
    const r = rng(424242);
    const spots: { x: number; z: number; s: number; k: number }[] = [];
    for (let i = 0; i < 26000 && spots.length < 2600; i++) {
      const x = (r() - 0.5) * 1100, z = (r() - 0.5) * 1100;
      if (Math.hypot(x, z) > 540 || !free(x, z)) continue;
      const inCampus = insideCompound(x, z, -3);
      if (!inCampus && r() < 0.35) continue;
      if (inCampus && r() < 0.6) continue;
      spots.push({ x, z, s: 0.7 + r() * 0.8, k: inCampus ? (r() < 0.6 ? 0 : 1) : Math.floor(r() * 3) });
      mark(x, z);
    }
    const trunkGeo = track(new THREE.CylinderGeometry(0.22, 0.38, 4, 6)); trunkGeo.translate(0, 2, 0);
    const mango = track(new THREE.IcosahedronGeometry(3.2, 1)); mango.scale(1.25, 0.85, 1.25); mango.translate(0, 5.6, 0);
    const acacia = track(new THREE.CylinderGeometry(4.2, 3.2, 1.6, 9)); acacia.translate(0, 6.2, 0);
    const banana = track(new THREE.ConeGeometry(2, 3.4, 5)); banana.translate(0, 3.2, 0);
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#5b4330', roughness: 1 }));
    const crownMat = track(new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }));
    const greens = ['#3d7a31', '#4b8a35', '#2f6b2c', '#5a8f3a'].map((c) => new THREE.Color(c));
    const kinds = [mango, acacia, banana];
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, spots.length));
    const crowns = kinds.map((g, k) => new THREE.InstancedMesh(g, crownMat, Math.max(1, spots.filter((s) => s.k === k).length)));
    const counts = [0, 0, 0];
    const d = new THREE.Object3D();
    let ti = 0;
    for (const s of spots) {
      d.position.set(s.x, 0, s.z);
      d.rotation.set(0, r() * Math.PI * 2, 0);
      d.scale.setScalar(s.s);
      d.updateMatrix();
      if (s.k !== 2) trunks.setMatrixAt(ti++, d.matrix);
      crowns[s.k].setMatrixAt(counts[s.k], d.matrix);
      crowns[s.k].setColorAt(counts[s.k], greens[Math.floor(r() * greens.length)]);
      counts[s.k]++;
    }
    trunks.count = ti;
    crowns.forEach((c, k) => { c.count = counts[k]; });
    for (const m of [trunks, ...crowns]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); disposables.push(m); }
  }

  /* ---------------------------------------------------------- street lamps ----------------- */
  function buildStreetLamps() {
    const campusLamps = [[10, -24], [50, -24], [10, 24], [50, 24], [70, 4], [70, -4], [-2, 26], [-30, 26], [-30, -28], [-55, -28]].map(([x, z]) => ({ x: CX + x, z: CZ + z }));
    const spots = [...streetLampSpots.filter((s) => Math.hypot(s.x - CX, s.z - CZ) < 520), ...campusLamps];
    const poleGeo = track(new THREE.CylinderGeometry(0.07, 0.11, 7, 6)); poleGeo.translate(0, 3.5, 0);
    const headGeo = track(new THREE.BoxGeometry(0.5, 0.18, 1.1)); headGeo.translate(0, 7, 0.4);
    const poles = new THREE.InstancedMesh(poleGeo, track(new THREE.MeshStandardMaterial({ color: '#6f7377', metalness: 0.5, roughness: 0.5 })), spots.length);
    const headMat = track(new THREE.MeshStandardMaterial({ color: '#d8d8d0', emissive: '#ffd48a', emissiveIntensity: 0 }));
    nightMats.push(headMat);
    const heads = new THREE.InstancedMesh(headGeo, headMat, spots.length);
    const d = new THREE.Object3D();
    spots.forEach((s, i) => { d.position.set(s.x, 0, s.z); d.rotation.set(0, i * 2.3, 0); d.updateMatrix(); poles.setMatrixAt(i, d.matrix); heads.setMatrixAt(i, d.matrix); });
    poles.castShadow = true;
    scene.add(poles, heads);
    disposables.push(poles, heads);
    // pools of light on the campus at night (a few real lights; the rest only glow)
    for (const s of campusLamps.slice(0, 6)) {
      const l = new THREE.PointLight('#ffcf8a', 0, 34, 1.6);
      l.position.set(s.x, 6.5, s.z);
      scene.add(l);
      campusLights.push(l);
    }
  }

  /* ---------------------------------------------------------- traffic ---------------------- */
  type Mover = { path: Path; s: number; dir: 1 | -1; speed: number; lane: number; kind: number; phase: number; visibleAt: number };
  const vehicles: Mover[] = [];
  let vehicleMeshes: THREE.InstancedMesh[] = [];
  let headlights: THREE.InstancedMesh | null = null;
  let taillights: THREE.InstancedMesh | null = null;

  const colored = (g: THREE.BufferGeometry, c: string) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng !== g) g.dispose();
    ng.deleteAttribute('uv');
    const col = new THREE.Color(c), n = ng.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return ng;
  };
  const box = (w: number, h: number, l: number, x: number, y: number, z: number, c: string) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return colored(g, c); };
  const wheel = (x: number, z: number, r = 0.34) => { const g = new THREE.CylinderGeometry(r, r, 0.22, 12); g.rotateZ(Math.PI / 2); g.translate(x, r, z); return colored(g, '#1b1b1b'); };
  const ball = (r: number, x: number, y: number, z: number, c: string) => { const g = new THREE.SphereGeometry(r, 10, 8); g.translate(x, y, z); return colored(g, c); };
  const merged = (gs: THREE.BufferGeometry[]) => { const m = mergeGeometries(gs); gs.forEach((x) => x.dispose()); return track(m); };

  function buildTraffic() {
    // 0 boda-boda (motorcycle taxi with rider and passenger), 1 car, 2 matatu taxi (white minibus, blue checked band)
    const boda = merged([
      wheel(0, 0.62, 0.3), wheel(0, -0.62, 0.3), box(0.3, 0.32, 1.35, 0, 0.62, 0, '#c9c9c9'), box(0.22, 0.16, 0.8, 0, 0.88, -0.1, '#202020'),
      box(0.7, 0.06, 0.06, 0, 1.12, 0.52, '#333333'),
      box(0.42, 0.6, 0.26, 0, 1.2, 0.05, '#2b4c7e'), ball(0.15, 0, 1.66, 0.05, '#d7a21e'),       // rider with helmet
      box(0.38, 0.55, 0.24, 0, 1.18, -0.5, '#7a2e2e'), ball(0.13, 0, 1.6, -0.5, '#3b2418'),       // passenger
    ]);
    const car = merged([
      wheel(-0.82, 1.25), wheel(0.82, 1.25), wheel(-0.82, -1.25), wheel(0.82, -1.25),
      box(1.74, 0.68, 4.2, 0, 0.72, 0, '#ffffff'), box(1.56, 0.6, 2.1, 0, 1.36, -0.2, '#23303a'),
    ]);
    const matatu = merged([
      wheel(-0.86, 1.6, 0.36), wheel(0.86, 1.6, 0.36), wheel(-0.86, -1.6, 0.36), wheel(0.86, -1.6, 0.36),
      box(1.88, 1.8, 4.9, 0, 1.3, 0, '#f4f4f2'), box(1.9, 0.52, 3.9, 0, 1.72, -0.35, '#26313a'),
      box(1.9, 0.22, 4.92, 0, 1.18, 0, '#1f4aa8'), box(1.9, 0.5, 0.06, 0, 1.75, 2.45, '#26313a'),
    ]);
    const carColors = ['#f2f2f2', '#c7c9cc', '#2a2a2a', '#8f1d1d', '#1d3c78', '#e8e2d0', '#5d6b2f'].map((c) => new THREE.Color(c));
    const mainRoads = roadPaths.filter((p) => ['secondary', 'tertiary', 'unclassified', 'primary', 'trunk'].includes(p.kind) && p.len > 40);
    const sideRoads = roadPaths.filter((p) => ['residential', 'living_street'].includes(p.kind) && p.len > 60);
    const r = rng(777);
    const want = [70, 26, 14];
    for (let k = 0; k < 3; k++) for (let i = 0; i < want[k]; i++) {
      const pool = (k === 0 && r() < 0.45) || !mainRoads.length ? sideRoads : mainRoads;
      if (!pool.length) continue;
      const path = pool[Math.floor(r() * pool.length)];
      const slow = path.kind === 'residential';
      vehicles.push({
        path, s: r() * path.len, dir: r() < 0.5 ? 1 : -1, kind: k, phase: 0,
        speed: (k === 0 ? 7 + r() * 5 : k === 1 ? 6 + r() * 4 : 5 + r() * 3) * (slow ? 0.55 : 1),
        lane: k === 0 ? 1.2 + r() * 1.2 : 1.8, visibleAt: r(),
      });
    }
    vehicles.sort((a, b) => a.kind - b.kind);
    const mat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 }));
    vehicleMeshes = [boda, car, matatu].map((g, k) => {
      const n = vehicles.filter((v) => v.kind === k).length;
      const m = new THREE.InstancedMesh(g, mat, Math.max(1, n));
      m.count = n;
      for (let i = 0; i < n; i++) m.setColorAt(i, k === 1 ? carColors[Math.floor(r() * carColors.length)] : new THREE.Color('#ffffff'));
      m.castShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      disposables.push(m);
      return m;
    });
    const lightGeo = track(new THREE.BoxGeometry(1.2, 0.16, 0.05));
    headlights = new THREE.InstancedMesh(lightGeo, track(new THREE.MeshBasicMaterial({ color: '#fff6d8', toneMapped: false })), Math.max(1, vehicles.length));
    taillights = new THREE.InstancedMesh(lightGeo, track(new THREE.MeshBasicMaterial({ color: '#ff2a1a', toneMapped: false })), Math.max(1, vehicles.length));
    headlights.frustumCulled = taillights.frustumCulled = false;
    scene.add(headlights, taillights);
    disposables.push(headlights, taillights);
  }

  /* ---------------------------------------------------------- people ----------------------- */
  const people: Mover[] = [];
  let bodyMesh: THREE.InstancedMesh | null = null, headMesh: THREE.InstancedMesh | null = null, legMesh: THREE.InstancedMesh | null = null;
  const campusPaths = [
    [[86, 1], [60, 1], [51, 1]], [[51, -20], [9, -20], [9, 20], [51, 20], [51, -20]], [[30, -20], [30, -41]],
    [[9, 0], [-11, 0]], [[9, 26], [-30, 26], [-12, 37]], [[51, 20], [42, 37]], [[51, -20], [52, -34]],
    [[9, -28], [-57, -28], [-57, -35]], [[-11, 12], [-38, 18]], [[-80, -10], [-42, -10], [-42, 45], [-80, 45], [-80, -10]],
    [[75, -14], [75, -26], [60, -26]], [[86, -1], [110, -1]],
  ].map((pts) => makePath(pts.flatMap(([x, z]) => [CX + x, CZ + z]), 'campus'));

  function buildPeople() {
    const r = rng(31337);
    const near = roadPaths.filter((p) => p.len > 25 && Math.hypot(p.pts[0] - CX, p.pts[1] - CZ) < 420);
    const N_CAMPUS = 150, N_TOWN = near.length ? 170 : 0;
    for (let i = 0; i < N_CAMPUS + N_TOWN; i++) {
      const onCampus = i < N_CAMPUS;
      const path = onCampus ? campusPaths[Math.floor(r() * campusPaths.length)] : near[Math.floor(r() * near.length)];
      const edge = path.kind === 'campus' ? 1.2 : path.kind === 'residential' ? 2.4 : 4.2; // walk at the roadside
      people.push({ path, s: r() * path.len, dir: r() < 0.5 ? 1 : -1, speed: 1 + r() * 0.6, lane: (r() < 0.5 ? -1 : 1) * edge * (0.7 + r() * 0.4), kind: onCampus ? 0 : 1, phase: r() * 10, visibleAt: r() });
    }
    const N = people.length;
    const torso = track(new THREE.CapsuleGeometry(0.19, 0.42, 3, 8)); torso.translate(0, 1.2, 0);
    const head = track(new THREE.SphereGeometry(0.12, 10, 8)); head.translate(0, 1.68, 0);
    const leg = track(new THREE.BoxGeometry(0.13, 0.82, 0.15)); leg.translate(0, -0.41, 0);
    const mat = track(new THREE.MeshStandardMaterial({ roughness: 0.8 }));
    bodyMesh = new THREE.InstancedMesh(torso, mat, N);
    headMesh = new THREE.InstancedMesh(head, mat, N);
    legMesh = new THREE.InstancedMesh(leg, mat, N * 2);
    const shirts = ['#f2f2f2', '#2f4f8f', '#a32b2b', '#e0b33a', '#1f7a5a', '#6b3fa0', BRAND, '#e86a2c', '#3a3a3a', '#d8c7a6', '#c2185b', '#0f766e'].map((c) => new THREE.Color(c));
    const trousers = ['#1f2a44', '#2b2b2b', '#4a3b2a', '#26364f', '#5b5b5b', '#7a1f3d'].map((c) => new THREE.Color(c));
    const skin = ['#3b2418', '#4a2d1f', '#5a3725', '#2f1c13'].map((c) => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
      bodyMesh.setColorAt(i, shirts[Math.floor(r() * shirts.length)]);
      headMesh.setColorAt(i, skin[Math.floor(r() * skin.length)]);
      const t = trousers[Math.floor(r() * trousers.length)];
      legMesh.setColorAt(i * 2, t);
      legMesh.setColorAt(i * 2 + 1, t);
    }
    for (const m of [bodyMesh, headMesh, legMesh]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); disposables.push(m); }
  }

  /* ---------------------------------------------------------- load the map ----------------- */
  const ac = new AbortController();
  const finishWorld = () => { buildTrees(); buildStreetLamps(); buildTraffic(); buildPeople(); stepMovers(0); lastLight = -1; };
  fetch('/data/nabweru-osm.json', { signal: ac.signal })
    .then((res) => { if (!res.ok) throw new Error(String(res.status)); return res.json() as Promise<OsmData>; })
    .then((data) => { buildNeighbourhood(data); finishWorld(); })
    .catch((e: unknown) => { if ((e as Error).name !== 'AbortError') finishWorld(); }); // without the map the campus still shows

  /* ---------------------------------------------------------- interaction ------------------ */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered: CampusBuildingId | null = null;
  let selected: CampusBuildingId | null = null;
  let downAt: { x: number; y: number } | null = null;
  const baseEmissive = new Map<THREE.MeshStandardMaterial, THREE.Color>();
  const paintHighlight = () => {
    for (const [id, group] of byId) {
      const on = id === hovered || id === selected;
      group.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => {
          if (!(mm instanceof THREE.MeshStandardMaterial) || nightMats.includes(mm)) return;
          if (!baseEmissive.has(mm)) baseEmissive.set(mm, mm.emissive.clone());
          mm.emissive.set(on ? (id === selected ? '#3a1a66' : '#24113f') : (baseEmissive.get(mm) as THREE.Color));
        });
      });
      labelEls.get(id)?.classList.toggle('is-active', id === selected);
    }
  };
  const pick = (ev: PointerEvent): CampusBuildingId | null => {
    const rect = labels.domElement.getBoundingClientRect();
    pointer.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    return (hit?.object.userData.id as CampusBuildingId | undefined) ?? null;
  };
  const onMove = (ev: PointerEvent) => {
    const id = pick(ev);
    if (id !== hovered) { hovered = id; labels.domElement.style.cursor = id ? 'pointer' : ''; paintHighlight(); }
  };
  const onDown = (ev: PointerEvent) => { downAt = { x: ev.clientX, y: ev.clientY }; };
  const onUp = (ev: PointerEvent) => {
    if (!downAt || Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) > 6) { downAt = null; return; }
    downAt = null;
    opts.onSelect(pick(ev));
  };
  labels.domElement.addEventListener('pointermove', onMove);
  labels.domElement.addEventListener('pointerdown', onDown);
  labels.domElement.addEventListener('pointerup', onUp);

  let flight: { fromPos: THREE.Vector3; toPos: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t0: number; ms: number } | null = null;
  const flyTo = (pos: THREE.Vector3, target: THREE.Vector3, ms = 1400) => {
    controls.autoRotate = false;
    if (opts.reducedMotion) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return; }
    flight = { fromPos: camera.position.clone(), toPos: pos, fromT: controls.target.clone(), toT: target, t0: performance.now(), ms };
  };
  const focus = (id: CampusBuildingId | null) => {
    selected = id;
    paintHighlight();
    if (!id) { flyTo(HOME_POS.clone(), HOME_TARGET.clone()); return; }
    const b = CAMPUS_BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    const target = toWorld(b.x, b.z).setY(Math.max(2, b.floors * FLOOR_H * 0.45));
    const size = Math.max(b.w, b.d);
    // look from the square's side so the entrance and sign are in view
    const from = b.id === 'gate' ? new THREE.Vector3(1, 0, 0.35) : new THREE.Vector3(30 - b.x, 0, -b.z);
    if (from.lengthSq() < 1) from.set(1, 0, 0.4);
    from.normalize().multiplyScalar(size * 1.3 + 26);
    flyTo(target.clone().add(from).setY(size * 0.55 + 16), target);
  };
  const streetView = () => {
    selected = null;
    paintHighlight();
    flyTo(toWorld(104, 9).setY(1.7), toWorld(40, -2).setY(3), 1800);
  };

  /* ---------------------------------------------------------- time of day ------------------ */
  let hours = kampalaHours();
  let speed = 1;
  let moving = !opts.reducedMotion;
  let lastLight = -1;
  const skyDay = new THREE.Color('#c9dcea'), skyDusk = new THREE.Color('#e0a27a'), skyNight = new THREE.Color('#0c1222');
  const warm = new THREE.Color('#ffb06a'), white = new THREE.Color('#fff4e2');
  const applyTime = () => {
    const s = sunVector(hours);
    const elev = s.y; // sine of the sun's height above the horizon
    const day = smooth(-0.08, 0.18, elev);
    const dusk = 1 - Math.abs(smooth(-0.12, 0.25, elev) * 2 - 1);
    su.sunPosition.value.copy(s).multiplyScalar(1000);
    su.rayleigh.value = 1.2 + dusk * 1.6;
    su.turbidity.value = 8 + dusk * 6;
    sun.intensity = 3.2 * smooth(-0.02, 0.25, elev);
    sun.color.copy(warm).lerp(white, smooth(0.05, 0.45, elev));
    sun.castShadow = elev > 0.02;
    hemi.intensity = 0.06 + 0.95 * day;
    hemi.color.set(day > 0.5 ? '#dfefff' : '#8899cc');
    moon.intensity = 0.35 * (1 - day);
    starMat.opacity = 1 - smooth(-0.15, 0.02, elev);
    renderer.toneMappingExposure = 0.5 + 0.12 * day + 0.25 * (1 - day);
    (scene.fog as THREE.Fog).color.copy(skyNight).lerp(skyDusk, Math.min(1, day * 2)).lerp(skyDay, smooth(0.15, 0.5, elev));
    const night = 1 - smooth(-0.06, 0.1, elev);
    for (const m of nightMats) m.emissiveIntensity = night * (m === houseMat ? 1.4 : 2.4);
    for (const l of campusLights) l.intensity = night * 60;
    if (headlights && taillights) headlights.visible = taillights.visible = night > 0.2;
  };
  /** how busy the streets and campus are at this hour (0–1) */
  const activity = (h: number, campus: boolean) => {
    const t = h % 24;
    if (campus) return t < 6.5 ? 0.03 : t < 8 ? smooth(6.5, 8, t) : t < 17.5 ? 1 : t < 21 ? 1 - smooth(17.5, 21, t) * 0.85 : 0.06;
    return t < 5.5 ? 0.12 : t < 7.5 ? 0.12 + smooth(5.5, 7.5, t) * 0.88 : t < 20 ? 1 : t < 23 ? 1 - smooth(20, 23, t) * 0.75 : 0.2;
  };

  const at = { x: 0, z: 0, dx: 0, dz: 0 };
  const dummy = new THREE.Object3D();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const advance = (m: Mover, dt: number) => {
    m.s += m.dir * m.speed * dt;
    if (m.s > m.path.len) { m.s = m.path.len; m.dir = -1; }
    if (m.s < 0) { m.s = 0; m.dir = 1; }
  };
  function stepMovers(dt: number) {
    /* vehicles drive on the LEFT, as in Uganda */
    const vAct = activity(hours, false);
    const counters = [0, 0, 0];
    vehicles.forEach((v, vi) => {
      advance(v, dt);
      const m = vehicleMeshes[v.kind];
      const idx = counters[v.kind]++;
      if (!m) return;
      if (v.visibleAt >= vAct) { m.setMatrixAt(idx, hidden); headlights?.setMatrixAt(vi, hidden); taillights?.setMatrixAt(vi, hidden); return; }
      sample(v.path, v.s, at);
      const dx = at.dx * v.dir, dz = at.dz * v.dir;
      const x = at.x + dz * v.lane, z = at.z - dx * v.lane; // left of travel
      const heading = Math.atan2(dx, dz);
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      m.setMatrixAt(idx, dummy.matrix);
      const len = v.kind === 0 ? 0.95 : v.kind === 1 ? 2.12 : 2.47, hy = v.kind === 2 ? 1 : 0.8;
      dummy.scale.set(v.kind === 0 ? 0.25 : 1, 1, 1);
      dummy.position.set(x + dx * len, hy, z + dz * len);
      dummy.updateMatrix();
      headlights?.setMatrixAt(vi, dummy.matrix);
      dummy.position.set(x - dx * len, hy, z - dz * len);
      dummy.updateMatrix();
      taillights?.setMatrixAt(vi, dummy.matrix);
    });
    vehicleMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (headlights && taillights) { headlights.instanceMatrix.needsUpdate = true; taillights.instanceMatrix.needsUpdate = true; }

    /* people walk, legs swinging */
    if (!bodyMesh || !headMesh || !legMesh) return;
    const cAct = activity(hours, true), tAct = activity(hours, false);
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      advance(p, dt);
      if (p.visibleAt >= (p.kind === 0 ? cAct : tAct)) {
        bodyMesh.setMatrixAt(i, hidden); headMesh.setMatrixAt(i, hidden); legMesh.setMatrixAt(i * 2, hidden); legMesh.setMatrixAt(i * 2 + 1, hidden);
        continue;
      }
      sample(p.path, p.s, at);
      const dx = at.dx * p.dir, dz = at.dz * p.dir;
      const x = at.x + at.dz * p.lane, z = at.z - at.dx * p.lane;
      const heading = Math.atan2(dx, dz);
      p.phase += dt * p.speed * 5.2;
      const swing = Math.sin(p.phase) * 0.55;
      const bob = Math.abs(Math.cos(p.phase)) * 0.04;
      dummy.position.set(x, bob, z);
      dummy.rotation.set(0, heading, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, dummy.matrix);
      headMesh.setMatrixAt(i, dummy.matrix);
      for (const side of [-1, 1]) {
        const lx = side * 0.1;
        dummy.position.set(x + Math.cos(heading) * lx, 0.84 + bob, z - Math.sin(heading) * lx);
        dummy.rotation.set(swing * side, heading, 0, 'YXZ');
        dummy.updateMatrix();
        legMesh.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), dummy.matrix);
      }
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    legMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------------------------------------------------------- loop ------------------------- */
  let raf = 0, visible = true, lastClock = -1;
  const clock = new THREE.Clock();
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, clock.getDelta());
    if (!visible) return;
    const t = clock.elapsedTime;
    if (moving) hours = (hours + (dt * speed) / 3600) % 24;
    if (Math.abs(hours - lastLight) > 0.004 || lastLight < 0) { applyTime(); lastLight = hours; }
    if (flight) {
      const k = Math.min(1, (performance.now() - flight.t0) / flight.ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
      controls.target.lerpVectors(flight.fromT, flight.toT, e);
      if (k >= 1) flight = null;
    }
    if (moving) {
      stepMovers(dt);
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 1.7 + i) * 0.25; });
    }
    // keep the sun's shadow box centred on what the camera is looking at
    sun.target.position.copy(controls.target).setY(0);
    sun.position.copy(sun.target.position).addScaledVector(sunVector(hours), 600);
    // road names only when zoomed out enough to need them
    const far = camera.position.distanceTo(controls.target) > 140;
    for (const o of roadLabels) o.visible = far;
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    if (opts.onClock && (lastClock < 0 || t - lastClock > 0.25)) { lastClock = t; opts.onClock(hours); }
  };
  applyTime();
  tick();

  const ro = new ResizeObserver(() => {
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
    renderer.setSize(width(), height());
    labels.setSize(width(), height());
  });
  ro.observe(host);
  // stop drawing while the model is scrolled out of view (saves battery on phones)
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(host);

  return {
    focus,
    streetView,
    setAutoRotate: (on) => { controls.autoRotate = on && !opts.reducedMotion; },
    setTime: (h) => { hours = ((h % 24) + 24) % 24; lastLight = -1; stepMovers(0); },
    setTimeSpeed: (s) => { speed = s; },
    setMoving: (on) => { moving = on; },
    dispose: () => {
      ac.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      labels.domElement.removeEventListener('pointermove', onMove);
      labels.domElement.removeEventListener('pointerdown', onDown);
      labels.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      const seen = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) seen.add(mesh.geometry);
        const m = mesh.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => seen.add(mm));
      });
      disposables.forEach((d) => seen.add(d));
      seen.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
    },
  };
}
