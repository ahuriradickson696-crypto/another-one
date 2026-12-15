// Vercel serverless function: receives the website's forms (contact, newsletter, visit booking,
// access to information requests, complaints and gift pledges).
//
// Set ONE of these in Vercel → Settings → Environment Variables:
//   Email via Resend (https://resend.com):  RESEND_API_KEY, FORMS_TO_EMAIL  (optional: FORMS_FROM_EMAIL)
//   Or a webhook (Zapier / Make / Slack):   FORMS_WEBHOOK_URL
// If neither is set this returns 503 and the website falls back to the visitor's email app.

import { clientIp, rateLimit } from './_redis.js';

// Every form the website can send, with the email subject the office receives.
const KINDS = {
  contact: { subject: 'AVIU website enquiry', needsMessage: true },
  newsletter: { subject: 'AVIU newsletter sign-up', needsMessage: false },
  visit: { subject: 'AVIU campus visit / open day booking', needsMessage: false },
  'info-request': { subject: 'AVIU access to information request', needsMessage: true },
  complaint: { subject: 'AVIU complaint or appeal enquiry', needsMessage: true },
  pledge: { subject: 'AVIU gift / pledge', needsMessage: false },
};

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  // 8 submissions per 10 minutes per visitor (shared across instances when Redis is set up)
  if (!(await rateLimit('forms', clientIp(req), 8, 600))) {
    res.status(429).json({ error: 'Too many submissions. Please try again in a few minutes.' });
    return;
  }

  const body = req.body || {};
  if (body.website) { // hidden spam trap field: real visitors never fill it in
    res.status(200).json({ ok: true });
    return;
  }

  const kind = Object.hasOwn(KINDS, body.kind) ? body.kind : 'contact';
  const email = clean(body.email, 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const fields = {
    name: clean(body.name, 120),
    email,
    phone: clean(body.phone, 40),
    topic: clean(body.topic, 60),
    message: clean(body.message, 4000),
    date: clean(body.date, 40),
    people: clean(body.people, 10),
    amount: clean(body.amount, 40),
  };
  if (kind !== 'newsletter' && (!fields.name || (KINDS[kind].needsMessage && !fields.message))) {
    res.status(400).json({ error: 'Please fill in your name and message.' });
    return;
  }

  const subject = `${KINDS[kind].subject}${fields.topic ? ` — ${fields.topic}` : ''}`;
  const text = kind === 'newsletter'
    ? `New newsletter sign-up: ${fields.email}`
    : [
        `Name: ${fields.name}`,
        `Email: ${fields.email}`,
        `Phone: ${fields.phone || '-'}`,
        `Topic: ${fields.topic || '-'}`,
        fields.date ? `Preferred date: ${fields.date}` : null,
        fields.people ? `Number of people: ${fields.people}` : null,
        fields.amount ? `Pledged amount: ${fields.amount}` : null,
        '',
        fields.message,
      ].filter((l) => l !== null).join('\n');

  try {
    if (process.env.RESEND_API_KEY && process.env.FORMS_TO_EMAIL) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.FORMS_FROM_EMAIL || 'AVIU Website <onboarding@resend.dev>',
          to: process.env.FORMS_TO_EMAIL.split(',').map((s) => s.trim()),
          reply_to: fields.email,
          subject,
          text,
        }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}`);
    } else if (process.env.FORMS_WEBHOOK_URL) {
      const r = await fetch(process.env.FORMS_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, subject, text, ...fields, text_slack: `*${subject}*\n${text}` }),
      });
      if (!r.ok) throw new Error(`Webhook ${r.status}`);
    } else {
      res.status(503).json({ error: 'Forms are not configured' });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('forms error', err);
    res.status(502).json({ error: 'Could not send your message. Please email info@aviu.ac.ug.' });
  }
}
