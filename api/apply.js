// Vercel serverless function: receives the Apply form and stores it in Redis.
// POST {action: 'status', reference, email} instead lets an applicant track their application.
//
// Needs a Redis database (Upstash, added from Vercel → Storage → Marketplace). Vercel adds the
// connection variables for you. Optional: RESEND_API_KEY + FORMS_TO_EMAIL to also email each application.
//
// Redis layout:
//   applications:seq              counter used for reference numbers
//   application:<n>               JSON of one application
//   applications:index            sorted set (score = time) of application numbers, newest = highest
//   apply:dup:<email>|<intake>    stops the same person submitting twice within 3 days
//   rl:apply:<ip>                 rate limit counter (works across all serverless instances)
import { redisConfigured, pipeline, cmd, clientIp, rateLimit } from './_redis.js';
import { STATUS_TEXT } from './_applyStatus.js';

const DUP_WINDOW_SECONDS = 3 * 24 * 3600;
const PENDING = 'pending';

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!redisConfigured) {
    res.status(503).json({ error: 'Applications are not configured' });
    return;
  }

  const body = req.body || {};
  if (body.action === 'status') return applicationStatus(req, res, body);
  if (body.website) { // hidden spam trap: real visitors never fill it in
    res.status(200).json({ ok: true });
    return;
  }

  const ip = clientIp(req);
  const app = {
    full_name: clean(body.full_name, 120),
    email: clean(body.email, 200).toLowerCase(),
    phone: clean(body.phone, 40),
    faculty: clean(body.faculty, 160),
    programme: clean(body.programme, 160),
    intake: clean(body.intake, 60),
    message: clean(body.message, 3000),
  };
  if (!app.full_name || app.full_name.length < 3) return res.status(400).json({ error: 'Please enter your full name.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(app.email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (app.phone.replace(/\D/g, '').length < 7) return res.status(400).json({ error: 'Please enter a valid phone / WhatsApp number.' });
  if (!app.faculty || !app.intake) return res.status(400).json({ error: 'Please choose a faculty and an intake.' });

  // 1. rate limit: 5 applications per 10 minutes per IP
  if (!(await rateLimit('apply', ip, 5, 600))) {
    res.status(429).json({ error: 'Too many submissions. Please try again in a few minutes.' });
    return;
  }

  const dupKey = `apply:dup:${app.email}|${app.intake}`;
  let claimed = false;
  try {
    // 2. duplicate check. SET ... NX claims the slot in one step, so two quick submissions
    //    (a double click, two tabs) cannot both create an application.
    claimed = (await cmd('SET', dupKey, PENDING, 'EX', DUP_WINDOW_SECONDS, 'NX')) === 'OK';
    if (!claimed) {
      const existing = await cmd('GET', dupKey);
      res.status(200).json({ ok: true, duplicate: true, ...(existing && existing !== PENDING ? { reference: existing } : {}) });
      return;
    }

    // 3. save
    const n = await cmd('INCR', 'applications:seq');
    const reference = `AVIU-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`;
    const record = { id: n, reference, status: 'new', submitted_at: new Date().toISOString(), ip, ...app };
    await pipeline([
      ['SET', `application:${n}`, JSON.stringify(record)],
      ['ZADD', 'applications:index', Date.now(), String(n)],
      ['SET', dupKey, reference, 'EX', DUP_WINDOW_SECONDS],
    ]);
    claimed = false; // saved: keep the duplicate marker

    // 4. optional email notification (never blocks or fails the application)
    if (process.env.RESEND_API_KEY && process.env.FORMS_TO_EMAIL) {
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.FORMS_FROM_EMAIL || 'AVIU Website <onboarding@resend.dev>',
          to: process.env.FORMS_TO_EMAIL.split(',').map((s) => s.trim()),
          reply_to: app.email,
          subject: `New AVIU application ${reference} — ${app.full_name}`,
          text: `Reference: ${reference}\nName: ${app.full_name}\nEmail: ${app.email}\nPhone: ${app.phone}\nFaculty: ${app.faculty}\nProgramme: ${app.programme || '-'}\nIntake: ${app.intake}\n\n${app.message || ''}`,
        }),
      }).catch(() => {});
    }

    res.status(200).json({ ok: true, reference });
  } catch (err) {
    console.error('apply error', err);
    // Saving failed: release the duplicate marker so the applicant can try again.
    if (claimed) await cmd('DEL', dupKey).catch(() => {});
    res.status(502).json({ error: 'Could not save your application. Please email info@aviu.ac.ug.' });
  }
}

// Track an application: needs the reference number AND the email used to apply, so nobody can
// look up someone else's application from a reference alone.
async function applicationStatus(req, res, body) {
  if (!(await rateLimit('apply-status', clientIp(req), 10, 600))) {
    return res.status(429).json({ error: 'Too many checks. Please try again in a few minutes.' });
  }
  const reference = clean(body.reference, 40).toUpperCase();
  const email = clean(body.email, 200).toLowerCase();
  const m = reference.match(/^AVIU-\d{4}-(\d{1,9})$/);
  const notFound = () => res.status(404).json({ error: 'We could not find an application with that reference number and email. Check both and try again.' });
  if (!m || !email) return notFound();
  try {
    const raw = await cmd('GET', `application:${Number(m[1])}`);
    const app = raw ? JSON.parse(raw) : null;
    if (!app || app.reference !== reference || app.email !== email) return notFound();
    const status = Object.hasOwn(STATUS_TEXT, app.status) ? app.status : 'new';
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      reference: app.reference,
      status,
      text: STATUS_TEXT[status],
      note: app.note || '',
      programme: app.programme || app.faculty,
      intake: app.intake,
      submitted_at: app.submitted_at,
      updated_at: app.updated_at || app.submitted_at,
    });
  } catch (err) {
    console.error('apply status error', err);
    return res.status(502).json({ error: 'Could not check your application right now. Please try again later.' });
  }
}
