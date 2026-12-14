/**
 * Places shown in the illustrative 3D campus (src/lib/campus3d.ts) and their descriptions.
 * Kept separate from the 3D code so pages can list them without loading three.js.
 * Positions are a stylised layout, not a surveyed plan.
 */
export type CampusBuildingId =
  | 'admin' | 'library' | 'innovation' | 'nursing' | 'computer' | 'lecture' | 'sports' | 'gate';

export type CampusBuilding = {
  id: CampusBuildingId;
  name: string;
  /** centre of the footprint on the ground (x, z) */
  x: number;
  z: number;
  /** footprint width (x) and depth (z) and number of storeys; 0 storeys = open ground */
  w: number;
  d: number;
  floors: number;
  accent?: string;
  description: string;
  /** related page on the website */
  link?: { label: string; path: string };
};

export const BRAND_PURPLE = '#421669';

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'admin', name: 'Administration Block', x: 0, z: -46, w: 52, d: 16, floors: 3, accent: BRAND_PURPLE,
    description: 'Offices of the Vice Chancellor, the Academic Registrar, Admissions and the Bursar. Visitors and applicants start here.',
    link: { label: 'Offices and contacts', path: '/offices' },
  },
  {
    id: 'library', name: 'University Library', x: -52, z: -6, w: 26, d: 30, floors: 2, accent: BRAND_PURPLE,
    description: 'A comprehensive physical and digital library with quiet study spaces, reference collections, and computer stations.',
    link: { label: 'Library', path: '/library' },
  },
  {
    id: 'innovation', name: 'Innovation Centre', x: 52, z: -6, w: 26, d: 30, floors: 2, accent: '#2f7fb8',
    description: 'A fully equipped facility with modern laboratories, prototyping equipment, and collaborative project spaces for student innovation.',
    link: { label: 'Innovation hub', path: '/student-life/innovation-hub' },
  },
  {
    id: 'nursing', name: 'Nursing Simulation Lab', x: -52, z: 42, w: 26, d: 22, floors: 2, accent: '#1f9e8f',
    description: 'High-fidelity patient manikins and clinical monitoring equipment for hands-on nursing education.',
    link: { label: 'Nursing programmes', path: '/programmes/nursing-midwifery' },
  },
  {
    id: 'computer', name: 'Computer Laboratories', x: 52, z: 42, w: 26, d: 22, floors: 2, accent: '#d17a22',
    description: 'Modern computing facilities with high-speed internet, specialised software, and technical support.',
    link: { label: 'Online learning', path: '/study/online' },
  },
  {
    id: 'lecture', name: 'Lecture Halls', x: -18, z: -92, w: 70, d: 22, floors: 3, accent: BRAND_PURPLE,
    description: 'Spacious, technology-enabled lecture halls designed for interactive and engaging learning.',
    link: { label: 'All programmes', path: '/programmes' },
  },
  {
    id: 'sports', name: 'Sports Grounds', x: 108, z: -78, w: 96, d: 64, floors: 0,
    description: 'Outdoor sports facilities including a football pitch, volleyball court, and athletics track.',
    link: { label: 'Sports and recreation', path: '/student-life/sports' },
  },
  {
    id: 'gate', name: 'Main Gate', x: 0, z: 112, w: 30, d: 4, floors: 0,
    description: 'The campus entrance at Nabweru, Wakiso District, about 1 km off the Nansana–Hoima Road.',
    link: { label: 'Campus map and directions', path: '/map' },
  },
];
