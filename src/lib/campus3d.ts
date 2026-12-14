/**
 * Illustrative 3D model of the AVIU campus at Nabweru (three.js).
 * The layout is a stylised impression built from the facilities the university lists; it is not a
 * surveyed plan. Used only by src/pages/about/Campus3D.tsx, which loads this file on demand.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

import {
  CAMPUS_BUILDINGS,
  BRAND_PURPLE as BRAND,
  type CampusBuilding,
  type CampusBuildingId,
} from '@/data/campus3dBuildings';

export type { CampusBuildingId };

const GOLD = '#c9a14a';
const FLOOR_H = 4;

export type CampusScene = {
  focus: (id: CampusBuildingId | null) => void;
  setAutoRotate: (on: boolean) => void;
  dispose: () => void;
};

type Options = {
  onSelect: (id: CampusBuildingId | null) => void;
  reducedMotion: boolean;
};

/* ------------------------------------------------------------------ textures ---------------- */

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Facade with rows of windows; repeats once per storey vertically. */
function facadeTexture(accent: string) {
  return canvasTexture(256, 128, (g) => {
    g.fillStyle = '#f2ece1';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = accent;
    g.fillRect(0, 118, 256, 10); // floor band
    for (let i = 0; i < 4; i++) {
      const x = 18 + i * 60;
      g.fillStyle = '#3b4a5a';
      g.fillRect(x, 30, 40, 58);
      g.fillStyle = 'rgba(170, 215, 255, .55)';
      g.fillRect(x + 3, 33, 16, 52);
      g.fillRect(x + 21, 33, 16, 52);
      g.fillStyle = '#d8cfc0';
      g.fillRect(x - 3, 88, 46, 5); // sill
    }
  });
}

function signTexture(text: string, accent: string) {
  return canvasTexture(512, 96, (g) => {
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
}

function skyTexture() {
  return canvasTexture(2, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5aa7e6');
    grad.addColorStop(0.55, '#a9d6f5');
    grad.addColorStop(1, '#e9f4fb');
    g.fillStyle = grad;
    g.fillRect(0, 0, 2, 256);
  });
}

/* ------------------------------------------------------------------ scene ------------------- */

/** Small seeded random so trees land in the same places on every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function createCampusScene(host: HTMLElement, opts: Options): CampusScene {
  const width = () => Math.max(1, host.clientWidth);
  const height = () => Math.max(1, host.clientHeight);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width(), height());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.setSize(width(), height());
  labels.domElement.className = 'campus3d-labels';
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog('#dcecf6', 260, 520);

  const camera = new THREE.PerspectiveCamera(42, width() / height(), 1, 1200);
  const HOME_POS = new THREE.Vector3(150, 120, 190);
  const HOME_TARGET = new THREE.Vector3(10, 0, -10);
  camera.position.copy(HOME_POS);

  const controls = new OrbitControls(camera, labels.domElement);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.46; // never under the ground
  controls.minDistance = 40;
  controls.maxDistance = 420;
  controls.autoRotate = !opts.reducedMotion;
  controls.autoRotateSpeed = 0.35;
  // Arrow keys pan only while the 3D view itself has keyboard focus, so normal page scrolling still works
  controls.listenToKeyEvents(host);
  controls.keyPanSpeed = 14;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  /* lights */
  scene.add(new THREE.HemisphereLight('#ffffff', '#5c7a3a', 1.1));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
  sun.position.set(-120, 180, 90);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -200; sc.right = 200; sc.top = 200; sc.bottom = -200; sc.near = 10; sc.far = 500;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const disposables: { dispose: () => void }[] = [];
  const mat = <T extends THREE.Material>(m: T) => { disposables.push(m); return m; };
  const geo = <T extends THREE.BufferGeometry>(g: T) => { disposables.push(g); return g; };

  /* ground: grass, murram (red earth) roads and a paved square */
  const grass = new THREE.Mesh(geo(new THREE.CircleGeometry(420, 64)), mat(new THREE.MeshLambertMaterial({ color: '#6fa64a' })));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  const murram = mat(new THREE.MeshLambertMaterial({ color: '#b5653a' }));
  const paving = mat(new THREE.MeshLambertMaterial({ color: '#d9d1c3' }));
  const flat = (w: number, d: number, x: number, z: number, m: THREE.Material, y = 0.05) => {
    const p = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, d)), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    p.receiveShadow = true;
    scene.add(p);
    return p;
  };
  flat(12, 300, 0, 150, murram);           // main road, out to the Nansana–Hoima Road
  flat(150, 10, 0, 18, murram);            // cross road between the blocks
  flat(10, 60, 92, -40, murram);           // road to the sports grounds
  flat(70, 54, 0, 12, paving, 0.08);       // central square
  flat(12, 36, 0, -26, paving, 0.08);      // walk to the administration block
  flat(8, 26, 0, -68, paving, 0.08);       // walk to the lecture halls

  /* buildings */
  const pickables: THREE.Object3D[] = [];
  const byId = new Map<CampusBuildingId, THREE.Group>();
  const labelEls = new Map<CampusBuildingId, HTMLButtonElement>();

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

  for (const b of CAMPUS_BUILDINGS) {
    const group = new THREE.Group();
    group.position.set(b.x, 0, b.z);
    group.userData.id = b.id;
    scene.add(group);
    byId.set(b.id, group);

    if (b.floors > 0) {
      const h = b.floors * FLOOR_H;
      const tex = facadeTexture(b.accent ?? BRAND);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      disposables.push(tex);
      const sideA = tex.clone(); sideA.repeat.set(Math.max(1, Math.round(b.w / 14)), b.floors); sideA.needsUpdate = true;
      const sideB = tex.clone(); sideB.repeat.set(Math.max(1, Math.round(b.d / 14)), b.floors); sideB.needsUpdate = true;
      disposables.push(sideA, sideB);
      const wallA = mat(new THREE.MeshLambertMaterial({ map: sideA }));
      const wallB = mat(new THREE.MeshLambertMaterial({ map: sideB }));
      const top = mat(new THREE.MeshLambertMaterial({ color: '#e7dfd2' }));
      // box faces: +x, -x, +y, -y, +z, -z
      const body = new THREE.Mesh(geo(new THREE.BoxGeometry(b.w, h, b.d)), [wallB, wallB, top, top, wallA, wallA]);
      body.position.y = h / 2;
      body.castShadow = body.receiveShadow = true;
      body.userData.id = b.id;
      group.add(body);
      pickables.push(body);

      // pitched iron-sheet roof
      // own material per building, so highlighting one building does not light up every roof
      const roofMat = mat(new THREE.MeshLambertMaterial({ color: '#7a4b3a' }));
      const roof = new THREE.Mesh(geo(new THREE.CylinderGeometry(0, 1, 1, 4, 1)), roofMat);
      roof.scale.set((b.w / 2) * 1.5, 5, (b.d / 2) * 1.5);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = h + 2.5;
      roof.castShadow = true;
      roof.userData.id = b.id;
      group.add(roof);
      pickables.push(roof);

      // name sign over the entrance (front faces the square)
      const facesSouth = b.z < 0 || Math.abs(b.x) < 1;
      const signTex = signTexture(b.name, b.accent ?? BRAND);
      disposables.push(signTex);
      const sign = new THREE.Mesh(geo(new THREE.PlaneGeometry(Math.min(b.w * 0.8, 30), 4.6)), mat(new THREE.MeshBasicMaterial({ map: signTex })));
      const sideways = Math.abs(b.x) > 30 && Math.abs(b.z) < 60;
      if (sideways) {
        sign.rotation.y = b.x < 0 ? Math.PI / 2 : -Math.PI / 2;
        sign.position.set(b.x < 0 ? b.w / 2 + 0.2 : -b.w / 2 - 0.2, FLOOR_H * 1.1, 0);
      } else {
        sign.position.set(0, FLOOR_H * 1.1, facesSouth ? b.d / 2 + 0.2 : -b.d / 2 - 0.2);
      }
      group.add(sign);

      // entrance canopy
      const canopy = new THREE.Mesh(geo(new THREE.BoxGeometry(10, 0.6, 4)), mat(new THREE.MeshLambertMaterial({ color: b.accent ?? BRAND })));
      if (sideways) {
        canopy.rotation.y = Math.PI / 2;
        canopy.position.set(b.x < 0 ? b.w / 2 + 2 : -b.w / 2 - 2, 3.4, 0);
      } else {
        canopy.position.set(0, 3.4, facesSouth ? b.d / 2 + 2 : -b.d / 2 - 2);
      }
      canopy.castShadow = true;
      group.add(canopy);

      addLabel(b, group, h + 9);
    } else if (b.id === 'sports') {
      buildSports(group, b);
      addLabel(b, group, 10);
    } else if (b.id === 'gate') {
      buildGate(group);
      addLabel(b, group, 14);
    }
  }

  function buildSports(group: THREE.Group, b: CampusBuilding) {
    const track = new THREE.Mesh(geo(new THREE.PlaneGeometry(b.w, b.d)), mat(new THREE.MeshLambertMaterial({ color: '#b34a32' })));
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.07;
    track.receiveShadow = true;
    track.userData.id = b.id;
    group.add(track);
    pickables.push(track);
    const pitch = new THREE.Mesh(geo(new THREE.PlaneGeometry(b.w - 16, b.d - 16)), mat(new THREE.MeshLambertMaterial({ color: '#4e9a3a' })));
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.1;
    pitch.receiveShadow = true;
    pitch.userData.id = b.id;
    group.add(pitch);
    pickables.push(pitch);
    const lineMat = mat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    const line = (w: number, d: number, x: number, z: number) => {
      const l = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, d)), lineMat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(x, 0.13, z);
      group.add(l);
    };
    const pw = b.w - 22, pd = b.d - 22;
    line(pw, 0.5, 0, -pd / 2); line(pw, 0.5, 0, pd / 2);
    line(0.5, pd, -pw / 2, 0); line(0.5, pd, pw / 2, 0);
    line(0.5, pd, 0, 0);
    const ring = new THREE.Mesh(geo(new THREE.RingGeometry(6.5, 7, 40)), lineMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.13;
    group.add(ring);
    const postMat = mat(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
    for (const side of [-1, 1]) {
      const goal = new THREE.Group();
      const post = geo(new THREE.CylinderGeometry(0.25, 0.25, 2.6, 8));
      for (const zz of [-3.6, 3.6]) {
        const p = new THREE.Mesh(post, postMat);
        p.position.set(0, 1.3, zz);
        p.castShadow = true;
        goal.add(p);
      }
      const bar = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.25, 0.25, 7.4, 8)), postMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.y = 2.6;
      goal.add(bar);
      goal.position.x = side * (pw / 2);
      group.add(goal);
    }
    // small stand
    const stand = new THREE.Mesh(geo(new THREE.BoxGeometry(40, 3, 6)), mat(new THREE.MeshLambertMaterial({ color: BRAND })));
    stand.position.set(0, 1.5, b.d / 2 + 5);
    stand.castShadow = true;
    group.add(stand);
  }

  function buildGate(group: THREE.Group) {
    for (const x of [-11, 11]) {
      const p = new THREE.Mesh(geo(new THREE.BoxGeometry(3, 9, 3)), mat(new THREE.MeshLambertMaterial({ color: '#efe7da' })));
      p.position.set(x, 4.5, 0);
      p.castShadow = true;
      p.userData.id = 'gate';
      group.add(p);
      pickables.push(p);
    }
    const beam = new THREE.Mesh(geo(new THREE.BoxGeometry(25, 3.2, 1.2)), mat(new THREE.MeshBasicMaterial({ map: (() => { const t = signTexture('Avance International University', BRAND); disposables.push(t); return t; })() })));
    beam.position.set(0, 9.2, 0);
    beam.userData.id = 'gate';
    group.add(beam);
    pickables.push(beam);
    // fence either side
    const fenceMat = mat(new THREE.MeshLambertMaterial({ color: '#cfc6b6' }));
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(geo(new THREE.BoxGeometry(140, 2.2, 0.6)), fenceMat);
      f.position.set(side * (12.5 + 70), 1.1, 0);
      f.castShadow = true;
      group.add(f);
    }
    // road sign towards the main road
    const signTex = signTexture('Nansana–Hoima Road  1 km', '#1d6b3a');
    disposables.push(signTex);
    const s = new THREE.Mesh(geo(new THREE.PlaneGeometry(16, 3)), mat(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })));
    s.position.set(14, 3.5, 60);
    group.add(s);
    const pole = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.2, 0.2, 3.5, 6)), mat(new THREE.MeshLambertMaterial({ color: '#555' })));
    pole.position.set(14, 1.2, 60);
    group.add(pole);
  }

  /* flagpoles on the square: Uganda and AVIU */
  const flagTex = (stripes: string[]) => canvasTexture(96, 64, (g) => {
    stripes.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * 64) / stripes.length, 96, 64 / stripes.length + 1); });
  });
  const flags: THREE.Mesh[] = [];
  ([[-8, ['#000000', '#fcdc04', '#d90000', '#000000', '#fcdc04', '#d90000']], [8, [BRAND, BRAND, GOLD, BRAND, BRAND]]] as const).forEach(([x, stripes]) => {
    const pole = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.25, 0.3, 16, 8)), mat(new THREE.MeshLambertMaterial({ color: '#dddddd' })));
    pole.position.set(x, 8, 12);
    pole.castShadow = true;
    scene.add(pole);
    const t = flagTex([...stripes]);
    disposables.push(t);
    const flag = new THREE.Mesh(geo(new THREE.PlaneGeometry(6, 4, 12, 1)), mat(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })));
    flag.position.set(x + 3, 13.6, 12);
    flag.castShadow = true;
    scene.add(flag);
    flags.push(flag);
  });

  /* trees: mango / acacia style, kept off roads, buildings and the pitch */
  const trunkGeo = geo(new THREE.CylinderGeometry(0.5, 0.8, 5, 6));
  const crownGeo = geo(new THREE.IcosahedronGeometry(4.5, 0));
  const trunkMat = mat(new THREE.MeshLambertMaterial({ color: '#6b4a2f' }));
  const crownMats = ['#3f7d34', '#4c8f3c', '#2f6b2c'].map((c) => mat(new THREE.MeshLambertMaterial({ color: c, flatShading: true })));
  const rand = rng(20260925);
  const blocked = (x: number, z: number) =>
    Math.abs(x) < 12 ||                                              // main road
    (Math.abs(z - 18) < 10 && Math.abs(x) < 80) ||                    // cross road
    (Math.abs(x) < 40 && z > -20 && z < 40) ||                       // square
    CAMPUS_BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + 6 && Math.abs(z - b.z) < b.d / 2 + 6) ||
    (Math.abs(x - 92) < 8 && z < -10 && z > -70);
  let planted = 0;
  for (let i = 0; i < 400 && planted < 90; i++) {
    const x = (rand() - 0.5) * 340;
    const z = (rand() - 0.5) * 300;
    if (blocked(x, z) || Math.hypot(x, z) > 190) continue;
    const s = 0.8 + rand() * 0.7;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 2.5;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(crownGeo, crownMats[Math.floor(rand() * crownMats.length)]);
    crown.position.y = 7;
    crown.scale.set(1.2, 0.8, 1.2);
    crown.castShadow = true;
    tree.add(trunk, crown);
    tree.scale.setScalar(s);
    tree.position.set(x, 0, z);
    tree.rotation.y = rand() * Math.PI;
    scene.add(tree);
    planted++;
  }

  /* ------------------------------------------------------------ interaction ----------------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered: CampusBuildingId | null = null;
  let selected: CampusBuildingId | null = null;
  let downAt: { x: number; y: number } | null = null;

  const pick = (ev: PointerEvent): CampusBuildingId | null => {
    const r = labels.domElement.getBoundingClientRect();
    pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    return (hit?.object.userData.id as CampusBuildingId | undefined) ?? null;
  };
  const paintHighlight = () => {
    for (const [id, group] of byId) {
      const on = id === hovered || id === selected;
      group.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        const list = Array.isArray(m) ? m : m ? [m] : [];
        list.forEach((mm) => {
          if ('emissive' in mm) (mm as THREE.MeshLambertMaterial).emissive.set(on ? (id === selected ? '#3a1a66' : '#24113f') : '#000000');
        });
      });
      labelEls.get(id)?.classList.toggle('is-active', id === selected);
    }
  };
  const onMove = (ev: PointerEvent) => {
    const id = pick(ev);
    if (id !== hovered) {
      hovered = id;
      labels.domElement.style.cursor = id ? 'pointer' : '';
      paintHighlight();
    }
  };
  const onDown = (ev: PointerEvent) => { downAt = { x: ev.clientX, y: ev.clientY }; };
  const onUp = (ev: PointerEvent) => {
    if (!downAt || Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) > 6) { downAt = null; return; } // a drag, not a click
    downAt = null;
    opts.onSelect(pick(ev));
  };
  labels.domElement.addEventListener('pointermove', onMove);
  labels.domElement.addEventListener('pointerdown', onDown);
  labels.domElement.addEventListener('pointerup', onUp);

  /* camera flights */
  let flight: { fromPos: THREE.Vector3; toPos: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t0: number; ms: number } | null = null;
  const flyTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
    if (opts.reducedMotion) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      return;
    }
    flight = { fromPos: camera.position.clone(), toPos: pos, fromT: controls.target.clone(), toT: target, t0: performance.now(), ms: 1100 };
  };
  const focus = (id: CampusBuildingId | null) => {
    selected = id;
    paintHighlight();
    controls.autoRotate = false;
    if (!id) { flyTo(HOME_POS.clone(), HOME_TARGET.clone()); return; }
    const b = CAMPUS_BUILDINGS.find((x) => x.id === id);
    if (!b) return;
    const target = new THREE.Vector3(b.x, Math.max(4, b.floors * FLOOR_H * 0.5), b.z);
    const size = Math.max(b.w, b.d);
    const dir = new THREE.Vector3(b.x * 0.15 + 30, 0, b.z < 60 ? 70 : -60).normalize();
    const pos = target.clone().add(dir.multiplyScalar(size * 1.5 + 30)).setY(size * 0.9 + 28);
    flyTo(pos, target);
  };

  /* ------------------------------------------------------------ loop / resize --------------- */
  let raf = 0;
  let visible = true;
  const clock = new THREE.Clock();
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (flight) {
      const k = Math.min(1, (performance.now() - flight.t0) / flight.ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(flight.fromPos, flight.toPos, e);
      controls.target.lerpVectors(flight.fromT, flight.toT, e);
      if (k >= 1) flight = null;
    }
    if (!opts.reducedMotion) {
      flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 1.6 + i) * 0.18; });
    }
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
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
    setAutoRotate: (on) => { controls.autoRotate = on && !opts.reducedMotion; },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      labels.domElement.removeEventListener('pointermove', onMove);
      labels.domElement.removeEventListener('pointerdown', onDown);
      labels.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
    },
  };
}
