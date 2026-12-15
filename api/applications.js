// Admissions-only: list applications stored in Redis.
//   GET /api/applications               → latest 100 as JSON
//   GET /api/applications?format=csv    → download as a CSV file (opens in Excel)
//   GET /api/applications?limit=500     → up to 1000
//   POST /api/applications {reference, status, note}  → update the status an applicant sees when tracking
//        status: new | reviewing | incomplete | offer | waitlist | unsuccessful | withdrawn
// Send the header  Authorization: Bearer <ADMIN_TOKEN>  (set ADMIN_TOKEN in Vercel to a long random string).
import { timingSafeEqual } from 'node:crypto';
import { redisConfigured, cmd } from './_redis.js';
import { STATUS_TEXT } from './_applyStatus.js';

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
// stop spreadsheet formula injection (a cell starting with = + - @ would run as a formula)
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^([=@\t\r]|[+-](?![\d\s]))/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const token = process.env.ADMIN_TOKEN;
  if (!token || !redisConfigured) return res.status(503).json({ error: 'Not configured' });
  const given = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!safeEqual(given, token)) return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'POST') {
    const body = req.body || {};
    const reference = String(body.reference || '').trim().toUpperCase();
    const status = String(body.status || '');
    const m = reference.match(/^AVIU-\d{4}-(\d{1,9})$/);
    if (!m || !Object.hasOwn(STATUS_TEXT, status)) {
      return res.status(400).json({ error: `Give a reference like AVIU-2026-00001 and a status: ${Object.keys(STATUS_TEXT).join(', ')}` });
    }
    try {
      const key = `application:${Number(m[1])}`;
      const raw = await cmd('GET', key);
      const app = raw ? JSON.parse(raw) : null;
      if (!app || app.reference !== reference) return res.status(404).json({ error: 'Application not found' });
      app.status = status;
      app.note = String(body.note ?? app.note ?? '').slice(0, 1000);
      app.updated_at = new Date().toISOString();
      await cmd('SET', key, JSON.stringify(app));
      return res.status(200).json({ ok: true, reference, status });
    } catch (err) {
      console.error('applications update error', err);
      return res.status(502).json({ error: 'Could not update the application' });
    }
  }

  try {
    const limit = Math.min(1000, Math.max(1, parseInt(req.query?.limit, 10) || 100));
    const ids = await cmd('ZREVRANGE', 'applications:index', 0, limit - 1);
    const rows = ids.length ? (await cmd('MGET', ...ids.map((i) => `application:${i}`))) : [];
    const apps = rows.filter(Boolean).map((r) => JSON.parse(r));
    const total = await cmd('ZCARD', 'applications:index');

    if (req.query?.format === 'csv') {
      const cols = ['reference', 'submitted_at', 'status', 'updated_at', 'note', 'full_name', 'email', 'phone', 'faculty', 'programme', 'intake', 'message'];
      const csv = [cols.join(','), ...apps.map((a) => cols.map((c) => csvCell(a[c])).join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="aviu-applications.csv"');
      return res.status(200).send('\ufeff' + csv);
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ total, count: apps.length, applications: apps });
  } catch (err) {
    console.error('applications error', err);
    res.status(502).json({ error: 'Could not read applications' });
  }
}
