/**
 * Places in the 3D campus (src/lib/campus3d.ts) and what they are for.
 * Kept apart from the 3D code so pages can list them without loading three.js.
 *
 * The surroundings in the 3D scene are real: roads and houses come from OpenStreetMap
 * (public/data/nabweru-osm.json, around Nabweru South). The campus itself is not mapped there, so the
 * compound is placed at an ESTIMATED position on the open block at the centre of that map,
 * and the buildings inside it are an illustrative layout of the facilities the university lists.
 */
export type CampusBuildingId =
  | 'admin' | 'library' | 'innovation' | 'nursing' | 'computer' | 'lecture' | 'sports' | 'gate';

export type CampusBuilding = {
  id: CampusBuildingId;
  name: string;
  /** centre of the footprint inside the compound, in metres (x = east, z = south of the compound centre) */
  x: number;
  z: number;
  /** footprint width (x) and depth (z) in metres, and storeys; 0 storeys = open ground or gate */
  w: number;
  d: number;
  floors: number;
  accent?: string;
  description: string;
  /** related page on the website */
  link?: { label: string; path: string };
};

export const BRAND_PURPLE = '#421669';

/** Estimated compound centre in the map's local metres (east, south) and its size; the main gate faces east. */
export const COMPOUND = { x: 20, z: -25, w: 176, d: 132 };

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'admin', name: 'Administration Block', x: -20, z: 0, w: 16, d: 46, floors: 3, accent: BRAND_PURPLE,
    description: 'Offices of the Vice Chancellor, the Academic Registrar, Admissions and the Bursar. Visitors and applicants start here.',
    link: { label: 'Offices and contacts', path: '/offices' },
  },
  {
    id: 'lecture', name: 'Lecture Halls', x: 10, z: -50, w: 58, d: 16, floors: 3, accent: BRAND_PURPLE,
    description: 'Spacious, technology-enabled lecture halls designed for interactive and engaging learning.',
    link: { label: 'All programmes', path: '/programmes' },
  },
  {
    id: 'innovation', name: 'Innovation Centre', x: 63, z: -46, w: 22, d: 22, floors: 2, accent: '#2f7fb8',
    description: 'A fully equipped facility with modern laboratories, prototyping equipment, and collaborative project spaces for student innovation.',
    link: { label: 'Innovation hub', path: '/student-life/innovation-hub' },
  },
  {
    id: 'library', name: 'University Library', x: -12, z: 47, w: 30, d: 18, floors: 2, accent: BRAND_PURPLE,
    description: 'A comprehensive physical and digital library with quiet study spaces, reference collections, and computer stations.',
    link: { label: 'Library', path: '/library' },
  },
  {
    id: 'nursing', name: 'Nursing Simulation Lab', x: 42, z: 47, w: 24, d: 18, floors: 2, accent: '#1f9e8f',
    description: 'High-fidelity patient manikins and clinical monitoring equipment for hands-on nursing education.',
    link: { label: 'Nursing programmes', path: '/programmes/nursing-midwifery' },
  },
  {
    id: 'computer', name: 'Computer Laboratories', x: -57, z: -46, w: 24, d: 20, floors: 2, accent: '#d17a22',
    description: 'Modern computing facilities with high-speed internet, specialised software, and technical support.',
    link: { label: 'Online learning', path: '/study/online' },
  },
  {
    id: 'sports', name: 'Sports Grounds', x: -61, z: 18, w: 44, d: 68, floors: 0,
    description: 'Outdoor sports facilities including a football pitch, volleyball court, and athletics track.',
    link: { label: 'Sports and recreation', path: '/student-life/sports' },
  },
  {
    id: 'gate', name: 'Main Gate', x: 88, z: 0, w: 4, d: 16, floors: 0,
    description: 'The campus entrance at Nabweru, Nansana Municipality, Wakiso District (Block 203, Plot 3312), about 1 km off the Nansana–Hoima Road.',
    link: { label: 'Campus map and directions', path: '/map' },
  },
];
