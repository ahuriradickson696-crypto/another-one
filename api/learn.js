// AVIU Learn — the e-learning system's server. One Vercel function (keeps the project under the
// Hobby plan's function limit); the browser sends POST { action, ...data } as JSON.
//
// Storage: the same Upstash Redis as the rest of the site (UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN).
// Admins:  LMS_ADMIN_EMAILS = comma-separated emails that become administrators when they register.
//          Administrators turn other accounts into lecturers from the Admin page.
// Local development without Redis: LMS_DEV_MEMORY=1 keeps data in memory (lost on restart; never use in production).
//
// Security: passwords hashed with scrypt (per-user salt), sessions are random 256-bit tokens in an HttpOnly,
// SameSite=Lax cookie, state-changing requests must come from this site (Origin check + custom header),
// rate-limited sign-in/registration, every action checks the caller's role and course membership,
// and all user text is stored as plain text (the page renders it as text, never as HTML).

import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pipeline as redisPipeline, redisConfigured, clientIp, rateLimit } from './_redis.js';

const scrypt = promisify(scryptCb);
const SESSION_DAYS = 14;
const COOKIE = 'aviu_learn';

/* ------------------------------------------------------------------ storage */

const mem = new Map(); // dev-only in-memory store, used when Redis is not configured and LMS_DEV_MEMORY=1
const memType = (k, make) => { if (!mem.has(k)) mem.set(k, make()); return mem.get(k); };
function memRun([c, ...a]) {
  const op = String(c).toUpperCase();
  switch (op) {
    case 'GET': { const v = mem.get(a[0]); return typeof v === 'string' ? v : null; }
    case 'SET': {
      const nx = a.includes('NX');
      if (nx && mem.has(a[0])) return null;
      mem.set(a[0], String(a[1]));
      return 'OK';
    }
    case 'DEL': return a.reduce((n, k) => n + (mem.delete(k) ? 1 : 0), 0);
    case 'EXPIRE': return 1;
    case 'INCR': { const v = Number(mem.get(a[0]) || 0) + 1; mem.set(a[0], String(v)); return v; }
    case 'SADD': { const s = memType(a[0], () => new Set()); const b = s.size; a.slice(1).forEach((x) => s.add(String(x))); return s.size - b; }
    case 'SREM': { const s = mem.get(a[0]); if (!s) return 0; let n = 0; a.slice(1).forEach((x) => { if (s.delete(String(x))) n++; }); return n; }
    case 'SMEMBERS': return [...(mem.get(a[0]) || [])];
    case 'SISMEMBER': return mem.get(a[0])?.has(String(a[1])) ? 1 : 0;
    case 'SCARD': return mem.get(a[0])?.size || 0;
    case 'HSET': { const h = memType(a[0], () => new Map()); let n = 0; for (let i = 1; i < a.length; i += 2) { if (!h.has(a[i])) n++; h.set(String(a[i]), String(a[i + 1])); } return n; }
    case 'HGET': return mem.get(a[0])?.get(String(a[1])) ?? null;
    case 'HDEL': { const h = mem.get(a[0]); if (!h) return 0; return a.slice(1).reduce((n, f) => n + (h.delete(String(f)) ? 1 : 0), 0); }
    case 'HGETALL': { const h = mem.get(a[0]); return h ? [...h].flat() : []; }
    case 'LPUSH': { const l = memType(a[0], () => []); a.slice(1).forEach((x) => l.unshift(String(x))); return l.length; }
    case 'LRANGE': { const l = mem.get(a[0]) || []; const end = Number(a[2]) < 0 ? l.length : Number(a[2]) + 1; return l.slice(Number(a[1]), end); }
    case 'LTRIM': { const l = mem.get(a[0]); if (l) mem.set(a[0], l.slice(Number(a[1]), Number(a[2]) + 1)); return 'OK'; }
    case 'LSET': { const l = mem.get(a[0]); if (l) l[Number(a[1])] = String(a[2]); return 'OK'; }
    case 'LREM': { const l = mem.get(a[0]); if (!l) return 0; const before = l.length; mem.set(a[0], l.filter((x) => x !== String(a[2]))); return before - mem.get(a[0]).length; }
    default: throw new Error(`dev store: unsupported ${op}`);
  }
}
const devMemory = !redisConfigured && process.env.LMS_DEV_MEMORY === '1' && process.env.VERCEL_ENV !== 'production';
const storageReady = redisConfigured || devMemory;
const run = (commands) => (redisConfigured ? redisPipeline(commands) : Promise.resolve(commands.map(memRun)));
const one = async (...args) => (await run([args]))[0];

const parse = (s) => { if (!s) return null; try { return JSON.parse(s); } catch { return null; } };
const hashToObjects = (arr) => { const out = []; for (let i = 0; i < (arr?.length || 0); i += 2) { const v = parse(arr[i + 1]); if (v) out.push(v); } return out; };
const hashToMap = (arr) => { const out = {}; for (let i = 0; i < (arr?.length || 0); i += 2) out[arr[i]] = parse(arr[i + 1]); return out; };

const K = {
  user: (id) => `lms:user:${id}`,
  email: (e) => `lms:email:${e}`,
  users: 'lms:users',
  sess: (t) => `lms:sess:${t}`,
  course: (id) => `lms:course:${id}`,
  courses: 'lms:courses',
  enrol: (cid) => `lms:enrol:${cid}`,
  mine: (uid) => `lms:mine:${uid}`, // courses a user studies
  teach: (uid) => `lms:teach:${uid}`, // courses a user teaches
  ann: (cid) => `lms:ann:${cid}`,
  asg: (cid) => `lms:asg:${cid}`,
  sub: (aid) => `lms:sub:${aid}`,
  quiz: (cid) => `lms:quiz:${cid}`,
  qatt: (qid) => `lms:qatt:${qid}`,
  topics: (cid) => `lms:topics:${cid}`,
  prog: (uid, cid) => `lms:prog:${uid}:${cid}`,
};

/* ------------------------------------------------------------------ helpers */

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };
const id = () => randomBytes(9).toString('base64url');
const now = () => new Date().toISOString();
const str = (v, max, required = false, label = 'This field') => {
  const s = String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
  if (required && !s) fail(400, `${label} is required.`);
  return s;
};
const safeUrl = (v) => {
  const s = str(v, 1000);
  if (!s) return '';
  try { const u = new URL(s); if (u.protocol === 'https:' || u.protocol === 'http:') return u.href; } catch { /* invalid */ }
  fail(400, 'Links must start with https:// or http://');
};
const num = (v, min, max, fallback = min) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; };
const isoDate = (v) => { const s = str(v, 40); if (!s) return ''; const d = new Date(s); if (Number.isNaN(d.getTime())) fail(400, 'Please enter a valid date.'); return d.toISOString(); };
const publicUser = (u) => u && { id: u.id, name: u.name, email: u.email, role: u.role, created: u.created, emailOptOut: Boolean(u.emailOptOut) };

/* Email notifications (optional): set RESEND_API_KEY, and LMS_FROM_EMAIL to a sender on a domain verified in Resend.
   Without them nothing is sent and everything else works the same. */
const siteUrl = (req) => process.env.SITE_URL || `https://${String(req.headers['x-forwarded-host'] || req.headers.host || 'aviu.ac.ug')}`;
async function sendMail(emails, subject, text) {
  const key = process.env.RESEND_API_KEY;
  const list = [...new Set(emails.filter(Boolean))];
  if (!key || !list.length) return;
  const from = process.env.LMS_FROM_EMAIL || process.env.FORMS_FROM_EMAIL || 'AVIU Learn <onboarding@resend.dev>';
  const self = (from.match(/<([^>]+)>/) || [null, from])[1];
  // students are blind-copied so they never see each other's addresses; Resend takes up to 50 recipients per email
  for (let i = 0; i < list.length; i += 45) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [self], bcc: list.slice(i, i + 45), subject, text: `${text}\n\n--\nAVIU Learn. To stop these emails, untick email notifications in My account.` }),
      });
      if (!r.ok) console.error('learn mail failed', r.status);
    } catch (err) { console.error('learn mail error', err); }
  }
}
async function studentEmails(course) {
  const ids = await one('SMEMBERS', K.enrol(course.id));
  if (!ids.length) return [];
  const docs = await run(ids.map((u) => ['GET', K.user(u)]));
  return docs.map(parse).filter((u) => u && !u.emailOptOut).map((u) => u.email);
}

/* File uploads (optional): connect a Vercel Blob store (Vercel → Storage → Blob), which adds BLOB_READ_WRITE_TOKEN. */
const MAX_UPLOAD = 3 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB; base64 adds a third
const UPLOAD_TYPES = {
  pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text', txt: 'text/plain', csv: 'text/csv',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', zip: 'application/zip',
};
const isBlobUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname.endsWith('.blob.vercel-storage.com'); } catch { return false; } };
const cleanFile = (f) => (f && typeof f === 'object' && isBlobUrl(f.url) ? { url: String(f.url).slice(0, 500), name: str(f.name, 160) || 'file', size: num(f.size, 0, MAX_UPLOAD, 0) } : null);
const cleanRubric = (input) => (Array.isArray(input) ? input : []).slice(0, 12)
  .map((r) => ({ criterion: str(r?.criterion, 300), points: num(r?.points, 1, 1000, 10) }))
  .filter((r) => r.criterion);
const adminEmails = () => String(process.env.LMS_ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const key = await scrypt(password, salt, 64);
  return { salt, hash: key.toString('hex') };
}
async function passwordMatches(password, user) {
  const { hash } = await hashPassword(password, user.salt);
  const a = Buffer.from(hash, 'hex'); const b = Buffer.from(user.hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}
function setSessionCookie(req, res, token, maxAge) {
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(String(req.headers.host || ''));
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${local ? '' : '; Secure'}`);
}

async function currentUser(req) {
  const token = readCookie(req, COOKIE);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const uid = await one('GET', K.sess(token));
  if (!uid) return null;
  return parse(await one('GET', K.user(uid)));
}
async function startSession(req, res, user) {
  const token = randomBytes(32).toString('base64url');
  await run([['SET', K.sess(token), user.id, 'EX', SESSION_DAYS * 86400]]);
  setSessionCookie(req, res, token, SESSION_DAYS * 86400);
}

const need = (user) => user || fail(401, 'Please sign in to continue.');
const getCourse = async (cid) => parse(await one('GET', K.course(str(cid, 40)))) || fail(404, 'Course not found.');
const isTeacher = (course, user) => Boolean(user) && (user.role === 'admin' || course.lecturerIds.includes(user.id));
const isEnrolled = async (course, user) => Boolean(user) && (await one('SISMEMBER', K.enrol(course.id), user.id)) === 1;
async function access(course, user) {
  if (isTeacher(course, user)) return 'teacher';
  if (await isEnrolled(course, user)) return 'student';
  return 'guest';
}
async function requireMember(cid, user) {
  need(user);
  const course = await getCourse(cid);
  const role = await access(course, user);
  if (role === 'guest') fail(403, 'Enrol in this course to see it.');
  return { course, role };
}
async function requireTeacher(cid, user) {
  need(user);
  const course = await getCourse(cid);
  if (!isTeacher(course, user)) fail(403, 'Only this course\'s lecturers can do that.');
  return course;
}
const courseCard = (c, extra = {}) => ({ id: c.id, code: c.code, title: c.title, summary: c.summary, published: c.published, lecturers: c.lecturerNames || [], modules: c.modules.length, ...extra });
const itemIds = (course) => course.modules.flatMap((m) => m.items.map((i) => i.id));

/* --------------------------------------------------------------- validation */

const ITEM_TYPES = ['page', 'video', 'link'];
const validId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(v);
function cleanModules(input) {
  if (!Array.isArray(input)) fail(400, 'Modules must be a list.');
  if (input.length > 60) fail(400, 'A course can have at most 60 modules.');
  return input.map((m) => {
    const items = Array.isArray(m?.items) ? m.items.slice(0, 80) : [];
    return {
      id: validId(m?.id) ? m.id : id(),
      title: str(m?.title, 160, true, 'Module title'),
      items: items.map((it) => ({
        id: validId(it?.id) ? it.id : id(),
        type: ITEM_TYPES.includes(it?.type) ? it.type : 'page',
        title: str(it?.title, 160, true, 'Item title'),
        body: str(it?.body, 20000),
        url: it?.type === 'page' ? '' : safeUrl(it?.url),
        minutes: num(it?.minutes, 0, 600, 0),
      })),
    };
  });
}
function cleanQuestions(input) {
  if (!Array.isArray(input) || input.length === 0) fail(400, 'Add at least one question.');
  if (input.length > 100) fail(400, 'A quiz can have at most 100 questions.');
  return input.map((q, n) => {
    const options = (Array.isArray(q?.options) ? q.options : []).map((o) => str(o, 300)).filter(Boolean).slice(0, 8);
    if (options.length < 2) fail(400, `Question ${n + 1} needs at least two answer options.`);
    const answer = num(q?.answer, 0, options.length - 1, -1);
    if (answer < 0 || !Number.isInteger(answer)) fail(400, `Choose the correct answer for question ${n + 1}.`);
    return { q: str(q?.q, 1000, true, `Question ${n + 1}`), options, answer, explain: str(q?.explain, 1000) };
  });
}

/* ------------------------------------------------------------------ actions */

const actions = {
  /* ----- accounts ----- */
  async me({ user }) { return { user: publicUser(user), storage: redisConfigured ? 'redis' : 'memory' }; },

  async register({ req, res, body }) {
    if (!(await rateLimit('lms-register', clientIp(req), 5, 3600))) fail(429, 'Too many sign-ups from this connection. Please try again later.');
    const name = str(body.name, 100, true, 'Your name');
    const email = str(body.email, 200, true, 'Email').toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(400, 'Please enter a valid email address.');
    const password = String(body.password || '');
    if (password.length < 8 || password.length > 200) fail(400, 'Your password must be at least 8 characters.');
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) fail(400, 'Use letters and at least one number in your password.');
    const uid = id();
    const claimed = await one('SET', K.email(email), uid, 'NX');
    if (!claimed) fail(409, 'An account with this email already exists. Please sign in.');
    const { salt, hash } = await hashPassword(password);
    const user = { id: uid, name, email, role: adminEmails().includes(email) ? 'admin' : 'student', salt, hash, created: now() };
    await run([['SET', K.user(uid), JSON.stringify(user)], ['SADD', K.users, uid]]);
    await startSession(req, res, user);
    return { user: publicUser(user) };
  },

  async login({ req, res, body }) {
    const email = str(body.email, 200, true, 'Email').toLowerCase();
    if (!(await rateLimit('lms-login', `${clientIp(req)}:${email}`, 8, 900))) fail(429, 'Too many sign-in attempts. Please wait 15 minutes and try again.');
    const uid = await one('GET', K.email(email));
    const user = uid ? parse(await one('GET', K.user(uid))) : null;
    const ok = user ? await passwordMatches(String(body.password || ''), user) : (await hashPassword('x'), false); // same work either way
    if (!user || !ok) fail(401, 'That email and password do not match an account.');
    await startSession(req, res, user);
    return { user: publicUser(user) };
  },

  async logout({ req, res }) {
    const token = readCookie(req, COOKIE);
    if (token) await one('DEL', K.sess(token));
    setSessionCookie(req, res, '', 0);
    return { ok: true };
  },

  async changePassword({ user, body }) {
    need(user);
    if (!(await passwordMatches(String(body.current || ''), user))) fail(400, 'Your current password is not correct.');
    const password = String(body.password || '');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) fail(400, 'Use at least 8 characters, with letters and a number.');
    const { salt, hash } = await hashPassword(password);
    await one('SET', K.user(user.id), JSON.stringify({ ...user, salt, hash }));
    return { ok: true };
  },

  async setPreferences({ user, body }) {
    need(user);
    const next = { ...user, emailOptOut: Boolean(body.emailOptOut) };
    await one('SET', K.user(user.id), JSON.stringify(next));
    return { user: publicUser(next) };
  },

  async upload({ user, body }) {
    const { course } = await requireMember(body.courseId, user);
    if (!process.env.BLOB_READ_WRITE_TOKEN) fail(503, 'File uploads are not set up yet. Please share a Google Drive or OneDrive link instead.');
    const name = str(body.name, 160, true, 'File name').replace(/[^\w.\- ]+/g, '_');
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (!Object.hasOwn(UPLOAD_TYPES, ext)) fail(400, `This file type is not allowed. Use one of: ${Object.keys(UPLOAD_TYPES).join(', ')}.`);
    const data = Buffer.from(String(body.data || ''), 'base64');
    if (!data.length) fail(400, 'The file is empty.');
    if (data.length > MAX_UPLOAD) fail(413, 'Files can be up to 3 MB. For bigger files, share a Google Drive or OneDrive link.');
    if (!(await rateLimit('lms-upload', user.id, 30, 3600))) fail(429, 'Too many uploads. Please try again later.');
    const { put } = await import('@vercel/blob');
    const blob = await put(`learn/${course.id}/${user.id}/${name}`, data, { access: 'public', addRandomSuffix: true, contentType: UPLOAD_TYPES[ext] });
    return { file: { url: blob.url, name, size: data.length } };
  },

  /* ----- administration ----- */
  async adminUsers({ user }) {
    if (need(user).role !== 'admin') fail(403, 'Administrators only.');
    const ids = await one('SMEMBERS', K.users);
    const docs = ids.length ? await run(ids.map((u) => ['GET', K.user(u)])) : [];
    return { users: docs.map(parse).filter(Boolean).map(publicUser).sort((a, b) => a.name.localeCompare(b.name)) };
  },
  async adminSetRole({ user, body }) {
    if (need(user).role !== 'admin') fail(403, 'Administrators only.');
    const role = ['student', 'lecturer', 'admin'].includes(body.role) ? body.role : fail(400, 'Unknown role.');
    const target = parse(await one('GET', K.user(str(body.userId, 40)))) || fail(404, 'User not found.');
    if (target.id === user.id && role !== 'admin') fail(400, 'You cannot remove your own administrator role.');
    await one('SET', K.user(target.id), JSON.stringify({ ...target, role }));
    return { user: publicUser({ ...target, role }) };
  },

  /* ----- courses ----- */
  async catalogue({ user }) {
    const ids = await one('SMEMBERS', K.courses);
    const docs = ids.length ? (await run(ids.map((c) => ['GET', K.course(c)]))).map(parse).filter(Boolean) : [];
    const mine = user ? new Set(await one('SMEMBERS', K.mine(user.id))) : new Set();
    return {
      courses: docs
        .filter((c) => c.published || isTeacher(c, user))
        .map((c) => courseCard(c, { enrolled: mine.has(c.id), teaching: isTeacher(c, user), needsKey: Boolean(c.enrolKey) }))
        .sort((a, b) => a.code.localeCompare(b.code)),
    };
  },

  async dashboard({ user }) {
    need(user);
    const [studyIds, teachIds] = await run([['SMEMBERS', K.mine(user.id)], ['SMEMBERS', K.teach(user.id)]]);
    let ids = [...new Set([...studyIds, ...teachIds])];
    if (user.role === 'admin') ids = await one('SMEMBERS', K.courses);
    if (ids.length === 0) return { courses: [], todo: [], announcements: [] };
    const courses = (await run(ids.map((c) => ['GET', K.course(c)]))).map(parse).filter(Boolean);
    const batch = courses.flatMap((c) => [['SMEMBERS', K.prog(user.id, c.id)], ['HGETALL', K.asg(c.id)], ['LRANGE', K.ann(c.id), 0, 2]]);
    const out = await run(batch);
    const cards = []; const todo = []; const announcements = [];
    const subChecks = [];
    courses.forEach((c, n) => {
      const done = new Set(out[n * 3]); const total = itemIds(c);
      const teaching = isTeacher(c, user);
      cards.push(courseCard(c, { teaching, enrolled: studyIds.includes(c.id), progress: total.length ? Math.round((100 * total.filter((i) => done.has(i)).length) / total.length) : 0 }));
      hashToObjects(out[n * 3 + 1]).forEach((a) => { if (!teaching) subChecks.push({ c, a }); });
      out[n * 3 + 2].map(parse).filter(Boolean).forEach((a) => announcements.push({ ...a, courseId: c.id, courseCode: c.code }));
    });
    if (subChecks.length) {
      const subs = await run(subChecks.map(({ a }) => ['HGET', K.sub(a.id), user.id]));
      subChecks.forEach(({ c, a }, n) => { if (!subs[n]) todo.push({ courseId: c.id, courseCode: c.code, id: a.id, title: a.title, due: a.due }); });
    }
    todo.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    announcements.sort((a, b) => b.at.localeCompare(a.at));
    return { courses: cards.sort((a, b) => a.code.localeCompare(b.code)), todo: todo.slice(0, 12), announcements: announcements.slice(0, 8) };
  },

  async courseCreate({ user, body }) {
    need(user);
    if (user.role === 'student') fail(403, 'Only lecturers and administrators can create courses.');
    const course = {
      id: id(), code: str(body.code, 20, true, 'Course code').toUpperCase(), title: str(body.title, 160, true, 'Course title'),
      summary: str(body.summary, 400), description: '', published: false, enrolKey: '',
      lecturerIds: [user.id], lecturerNames: [user.name], modules: [], created: now(),
    };
    await run([['SET', K.course(course.id), JSON.stringify(course)], ['SADD', K.courses, course.id], ['SADD', K.teach(user.id), course.id]]);
    return { course: courseCard(course) };
  },

  async courseUpdate({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const next = {
      ...course,
      code: str(body.code ?? course.code, 20, true, 'Course code').toUpperCase(),
      title: str(body.title ?? course.title, 160, true, 'Course title'),
      summary: str(body.summary ?? course.summary, 400),
      description: str(body.description ?? course.description, 20000),
      published: typeof body.published === 'boolean' ? body.published : course.published,
      enrolKey: str(body.enrolKey ?? course.enrolKey, 60),
      liveUrl: body.liveUrl === undefined ? course.liveUrl || '' : safeUrl(body.liveUrl),
      liveNote: str(body.liveNote ?? course.liveNote, 300),
    };
    await one('SET', K.course(course.id), JSON.stringify(next));
    return { ok: true };
  },

  async courseAddLecturer({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const email = str(body.email, 200, true, 'Email').toLowerCase();
    const uid = await one('GET', K.email(email));
    const target = uid ? parse(await one('GET', K.user(uid))) : null;
    if (!target) fail(404, 'No account uses that email.');
    if (target.role === 'student') fail(400, 'That account is a student. An administrator must make it a lecturer first.');
    if (!course.lecturerIds.includes(target.id)) {
      course.lecturerIds.push(target.id); course.lecturerNames.push(target.name);
      await run([['SET', K.course(course.id), JSON.stringify(course)], ['SADD', K.teach(target.id), course.id]]);
    }
    return { ok: true };
  },

  async courseDelete({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const [students, asgIds, quizIds] = await run([['SMEMBERS', K.enrol(course.id)], ['HGETALL', K.asg(course.id)], ['HGETALL', K.quiz(course.id)]]);
    const extra = [...hashToObjects(asgIds).map((a) => K.sub(a.id)), ...hashToObjects(quizIds).map((q) => K.qatt(q.id))];
    await run([
      ...(extra.length ? [['DEL', ...extra]] : []),
      ['DEL', K.course(course.id), K.enrol(course.id), K.ann(course.id), K.asg(course.id), K.quiz(course.id), K.topics(course.id)],
      ['SREM', K.courses, course.id],
      ...course.lecturerIds.map((l) => ['SREM', K.teach(l), course.id]),
      ...students.map((s) => ['SREM', K.mine(s), course.id]),
    ]);
    return { ok: true };
  },

  async courseGet({ user, body }) {
    const course = await getCourse(body.courseId);
    const role = await access(course, user);
    if (role === 'guest') {
      if (!course.published) fail(404, 'Course not found.');
      return { role, course: { ...courseCard(course), description: course.description, needsKey: Boolean(course.enrolKey), outline: course.modules.map((m) => ({ title: m.title, items: m.items.length })) } };
    }
    const [annRaw, asgRaw, quizRaw, topicRaw, done, students] = await run([
      ['LRANGE', K.ann(course.id), 0, 49], ['HGETALL', K.asg(course.id)], ['HGETALL', K.quiz(course.id)],
      ['HGETALL', K.topics(course.id)], ['SMEMBERS', K.prog(user.id, course.id)], ['SCARD', K.enrol(course.id)],
    ]);
    const assignments = hashToObjects(asgRaw).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    const quizzes = hashToObjects(quizRaw).sort((a, b) => a.created.localeCompare(b.created));
    const lookups = [...assignments.map((a) => ['HGET', K.sub(a.id), user.id]), ...quizzes.map((q) => ['HGET', K.qatt(q.id), user.id])];
    const mineRaw = role === 'student' && lookups.length ? await run(lookups) : [];
    const { enrolKey, ...safeCourse } = course;
    return {
      role,
      course: role === 'teacher' ? course : safeCourse,
      students,
      progress: done,
      announcements: annRaw.map(parse).filter(Boolean),
      assignments: assignments.map((a, n) => ({ ...a, mine: role === 'student' ? parse(mineRaw[n]) : undefined })),
      quizzes: quizzes.map((q, n) => {
        const attempts = role === 'student' ? parse(mineRaw[assignments.length + n]) || [] : undefined;
        // students never receive the answer key; after an attempt they see their result per question
        const questions = role === 'teacher' ? q.questions : q.questions.map(({ q: text, options }) => ({ q: text, options }));
        return { ...q, questions, attempts };
      }),
      topics: hashToObjects(topicRaw).sort((a, b) => b.at.localeCompare(a.at)),
      enrolKey: role === 'teacher' ? enrolKey : undefined,
    };
  },

  async enrol({ user, body }) {
    need(user);
    const course = await getCourse(body.courseId);
    if (!course.published) fail(404, 'Course not found.');
    if (course.enrolKey && str(body.key, 60) !== course.enrolKey) fail(403, 'That enrolment key is not correct. Ask your lecturer for it.');
    await run([['SADD', K.enrol(course.id), user.id], ['SADD', K.mine(user.id), course.id]]);
    return { ok: true };
  },

  async unenrol({ user, body }) {
    need(user);
    const cid = str(body.courseId, 40);
    await run([['SREM', K.enrol(cid), user.id], ['SREM', K.mine(user.id), cid]]);
    return { ok: true };
  },

  async people({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const ids = await one('SMEMBERS', K.enrol(course.id));
    const docs = ids.length ? (await run(ids.map((u) => ['GET', K.user(u)]))).map(parse).filter(Boolean) : [];
    return { students: docs.map(publicUser).sort((a, b) => a.name.localeCompare(b.name)), lecturers: course.lecturerNames };
  },

  async removeStudent({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const uid = str(body.userId, 40, true);
    await run([['SREM', K.enrol(course.id), uid], ['SREM', K.mine(uid), course.id]]);
    return { ok: true };
  },

  /* ----- content ----- */
  async modulesSave({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    course.modules = cleanModules(body.modules);
    await one('SET', K.course(course.id), JSON.stringify(course));
    return { modules: course.modules };
  },

  async progressSet({ user, body }) {
    const { course } = await requireMember(body.courseId, user);
    const itemId = str(body.itemId, 20, true);
    if (!itemIds(course).includes(itemId)) fail(404, 'Item not found.');
    await one(body.done ? 'SADD' : 'SREM', K.prog(user.id, course.id), itemId);
    return { ok: true };
  },

  async announcementPost({ req, user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const a = { id: id(), title: str(body.title, 200, true, 'Title'), body: str(body.body, 10000, true, 'Message'), author: user.name, at: now() };
    await run([['LPUSH', K.ann(course.id), JSON.stringify(a)], ['LTRIM', K.ann(course.id), 0, 199]]);
    await sendMail(await studentEmails(course), `[${course.code}] ${a.title}`, `${a.author} posted an announcement in ${course.code} ${course.title}:\n\n${a.body}\n\nOpen the course: ${siteUrl(req)}/learn/course/${course.id}/announcements`);
    return { announcement: a };
  },

  async announcementDelete({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const list = await one('LRANGE', K.ann(course.id), 0, -1);
    const raw = list.find((s) => parse(s)?.id === body.id);
    if (raw) await one('LREM', K.ann(course.id), 1, raw);
    return { ok: true };
  },

  /* ----- assignments ----- */
  async assignmentSave({ req, user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const existing = body.id ? parse(await one('HGET', K.asg(course.id), str(body.id, 20))) : null;
    const rubric = cleanRubric(body.rubric);
    const a = {
      id: existing?.id || id(), title: str(body.title, 200, true, 'Title'), instructions: str(body.instructions, 20000),
      due: isoDate(body.due), created: existing?.created || now(),
      // with a marking guide (rubric) the total is the sum of its criteria
      rubric, points: rubric.length ? rubric.reduce((t, r) => t + r.points, 0) : num(body.points, 1, 1000, 100),
      files: (Array.isArray(body.files) ? body.files : []).slice(0, 5).map(cleanFile).filter(Boolean),
    };
    await one('HSET', K.asg(course.id), a.id, JSON.stringify(a));
    if (!existing && course.published) {
      await sendMail(await studentEmails(course), `[${course.code}] New assignment: ${a.title}`, `A new assignment was set in ${course.code} ${course.title}: ${a.title}${a.due ? `\nDue: ${new Date(a.due).toUTCString()}` : ''}\n\nOpen it: ${siteUrl(req)}/learn/course/${course.id}/assignments/${a.id}`);
    }
    return { assignment: a };
  },

  async assignmentDelete({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const aid = str(body.id, 20, true);
    await run([['HDEL', K.asg(course.id), aid], ['DEL', K.sub(aid)]]);
    return { ok: true };
  },

  async submit({ user, body }) {
    const { course, role } = await requireMember(body.courseId, user);
    if (role !== 'student') fail(400, 'Only students submit work.');
    const a = parse(await one('HGET', K.asg(course.id), str(body.assignmentId, 20))) || fail(404, 'Assignment not found.');
    const prev = parse(await one('HGET', K.sub(a.id), user.id));
    if (prev?.grade != null) fail(400, 'This work has already been graded, so it cannot be changed.');
    const text = str(body.text, 50000); const link = safeUrl(body.link); const file = cleanFile(body.file);
    if (!text && !link && !file) fail(400, 'Write your answer, upload a file or add a link to your file.');
    const s = { userId: user.id, name: user.name, text, link, file, at: now(), late: Boolean(a.due && new Date() > new Date(a.due)), grade: null, feedback: '' };
    await one('HSET', K.sub(a.id), user.id, JSON.stringify(s));
    return { submission: s };
  },

  async submissions({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const aid = str(body.assignmentId, 20, true);
    const a = parse(await one('HGET', K.asg(course.id), aid)) || fail(404, 'Assignment not found.');
    return { assignment: a, submissions: hashToObjects(await one('HGETALL', K.sub(aid))).sort((x, y) => x.name.localeCompare(y.name)) };
  },

  async grade({ req, user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const a = parse(await one('HGET', K.asg(course.id), str(body.assignmentId, 20))) || fail(404, 'Assignment not found.');
    const uid = str(body.userId, 40, true);
    const s = parse(await one('HGET', K.sub(a.id), uid)) || fail(404, 'Submission not found.');
    const rubric = a.rubric || [];
    const scores = rubric.length && Array.isArray(body.scores) ? rubric.map((r, i) => num(body.scores[i], 0, r.points, 0)) : null;
    const grade = scores ? scores.reduce((t, x) => t + x, 0) : num(body.grade, 0, a.points, 0);
    const next = { ...s, grade, scores, feedback: str(body.feedback, 10000), gradedAt: now(), gradedBy: user.name };
    await one('HSET', K.sub(a.id), uid, JSON.stringify(next));
    const student = parse(await one('GET', K.user(uid)));
    if (student && !student.emailOptOut && s.grade == null) {
      await sendMail([student.email], `[${course.code}] Your work has been marked: ${a.title}`, `Your submission for "${a.title}" in ${course.code} has been marked: ${grade} / ${a.points}.\n\nSee your feedback: ${siteUrl(req)}/learn/course/${course.id}/assignments/${a.id}`);
    }
    return { submission: next };
  },

  /* ----- quizzes ----- */
  async quizSave({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const existing = body.id ? parse(await one('HGET', K.quiz(course.id), str(body.id, 20))) : null;
    const q = {
      id: existing?.id || id(), title: str(body.title, 200, true, 'Title'), instructions: str(body.instructions, 5000),
      maxAttempts: num(body.maxAttempts, 1, 20, 1), points: num(body.points, 1, 1000, 10), due: isoDate(body.due),
      questions: cleanQuestions(body.questions), created: existing?.created || now(),
    };
    await one('HSET', K.quiz(course.id), q.id, JSON.stringify(q));
    return { quiz: q };
  },

  async quizDelete({ user, body }) {
    const course = await requireTeacher(body.courseId, user);
    const qid = str(body.id, 20, true);
    await run([['HDEL', K.quiz(course.id), qid], ['DEL', K.qatt(qid)]]);
    return { ok: true };
  },

  async quizAttempt({ user, body }) {
    const { course, role } = await requireMember(body.courseId, user);
    if (role !== 'student') fail(400, 'Only students take quizzes. Use the preview to check your questions.');
    const q = parse(await one('HGET', K.quiz(course.id), str(body.quizId, 20))) || fail(404, 'Quiz not found.');
    const attempts = parse(await one('HGET', K.qatt(q.id), user.id)) || [];
    if (attempts.length >= q.maxAttempts) fail(400, 'You have used all your attempts for this quiz.');
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const pick = (v) => (typeof v === 'number' && Number.isInteger(v) ? v : null); // a blank answer is never correct
    const results = q.questions.map((qq, n) => ({ correct: pick(answers[n]) === qq.answer, answer: qq.answer, chosen: pick(answers[n]), explain: qq.explain }));
    const correct = results.filter((r) => r.correct).length;
    const attempt = { at: now(), correct, total: q.questions.length, score: Math.round((q.points * correct) / q.questions.length * 10) / 10, results };
    attempts.push(attempt);
    await one('HSET', K.qatt(q.id), user.id, JSON.stringify(attempts));
    return { attempt, attemptsLeft: q.maxAttempts - attempts.length };
  },

  /* ----- discussions ----- */
  async topicCreate({ user, body }) {
    const { course } = await requireMember(body.courseId, user);
    const t = { id: id(), title: str(body.title, 200, true, 'Title'), body: str(body.body, 10000, true, 'Message'), author: user.name, authorId: user.id, at: now(), replies: [] };
    await one('HSET', K.topics(course.id), t.id, JSON.stringify(t));
    return { topic: t };
  },

  async topicReply({ user, body }) {
    const { course } = await requireMember(body.courseId, user);
    const t = parse(await one('HGET', K.topics(course.id), str(body.topicId, 20))) || fail(404, 'Discussion not found.');
    if (t.replies.length >= 500) fail(400, 'This discussion is full. Please start a new one.');
    const r = { id: id(), body: str(body.body, 10000, true, 'Reply'), author: user.name, authorId: user.id, at: now() };
    t.replies.push(r);
    await one('HSET', K.topics(course.id), t.id, JSON.stringify(t));
    return { topic: t };
  },

  async topicDelete({ user, body }) {
    const { course, role } = await requireMember(body.courseId, user);
    const t = parse(await one('HGET', K.topics(course.id), str(body.topicId, 20))) || fail(404, 'Discussion not found.');
    if (role !== 'teacher' && t.authorId !== user.id) fail(403, 'You can only delete your own discussions.');
    await one('HDEL', K.topics(course.id), t.id);
    return { ok: true };
  },

  /* ----- grades ----- */
  async grades({ user, body }) {
    const { course, role } = await requireMember(body.courseId, user);
    const [asgRaw, quizRaw] = await run([['HGETALL', K.asg(course.id)], ['HGETALL', K.quiz(course.id)]]);
    const assignments = hashToObjects(asgRaw).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    const quizzes = hashToObjects(quizRaw).sort((a, b) => a.created.localeCompare(b.created));
    const columns = [
      ...assignments.map((a) => ({ id: a.id, kind: 'assignment', title: a.title, points: a.points })),
      ...quizzes.map((q) => ({ id: q.id, kind: 'quiz', title: q.title, points: q.points })),
    ];
    const subsAll = columns.length ? await run(columns.map((c) => ['HGETALL', c.kind === 'assignment' ? K.sub(c.id) : K.qatt(c.id)])) : [];
    const maps = subsAll.map(hashToMap);
    const cell = (n, uid) => {
      const v = maps[n][uid];
      if (!v) return { status: 'missing', score: null };
      if (columns[n].kind === 'quiz') return { status: 'graded', score: Math.max(...v.map((a) => a.score)) };
      return v.grade == null ? { status: 'submitted', score: null, late: v.late } : { status: 'graded', score: v.grade, late: v.late, feedback: v.feedback };
    };
    const row = (uid) => {
      const cells = columns.map((_, n) => cell(n, uid));
      const graded = cells.map((c, n) => ({ c, p: columns[n].points })).filter(({ c }) => c.status === 'graded');
      const earned = graded.reduce((s, { c }) => s + c.score, 0); const possible = graded.reduce((s, { p }) => s + p, 0);
      return { cells, percent: possible ? Math.round((1000 * earned) / possible) / 10 : null };
    };
    if (role === 'student') return { columns, me: row(user.id) };
    const ids = await one('SMEMBERS', K.enrol(course.id));
    const docs = ids.length ? (await run(ids.map((u) => ['GET', K.user(u)]))).map(parse).filter(Boolean) : [];
    return { columns, students: docs.sort((a, b) => a.name.localeCompare(b.name)).map((s) => ({ id: s.id, name: s.name, email: s.email, ...row(s.id) })) };
  },
};

/* ------------------------------------------------------------------ handler */

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  // Only this website may call the API: cross-site forms cannot set this header or pass the Origin check.
  const origin = String(req.headers.origin || '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (req.headers['x-requested-with'] !== 'AVIU-Learn' || (origin && origin.replace(/^https?:\/\//, '') !== host)) {
    res.status(403).json({ error: 'Request refused.' });
    return;
  }
  if (!storageReady) {
    res.status(503).json({ error: 'The learning system is not set up yet: its database (Upstash Redis) is not connected. Please contact the ICT office.' });
    return;
  }
  if (!(await rateLimit('lms', clientIp(req), 300, 300))) {
    res.status(429).json({ error: 'Too many requests. Please slow down and try again in a few minutes.' });
    return;
  }
  const body = (typeof req.body === 'object' && req.body) || {};
  const action = actions[body.action];
  if (!Object.hasOwn(actions, String(body.action)) || typeof action !== 'function') {
    res.status(400).json({ error: 'Unknown action.' });
    return;
  }
  try {
    const user = await currentUser(req);
    res.status(200).json(await action({ req, res, body, user }));
  } catch (err) {
    if (err instanceof HttpError) { res.status(err.status).json({ error: err.message }); return; }
    console.error('learn api error', err);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  }
}
