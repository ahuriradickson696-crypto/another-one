// Vercel serverless function: keeps the Gemini API key on the server.
// Set GEMINI_API_KEY in Vercel → Settings → Environment Variables.
// gemini-2.0-flash was shut down on 1 June 2026 and gemini-2.5-flash is scheduled to follow on 16 Oct 2026,
// so the current model comes first. Optionally set GEMINI_MODEL in Vercel to override without a code change.
//
// The assistant's instructions come from api/_knowledge.js (generated at build time from
// src/lib/siteKnowledge.ts). The browser only sends the conversation, so nobody can call this endpoint
// with their own instructions and use the key for unrelated work.
import { SITE_KNOWLEDGE } from './_knowledge.js';
import { clientIp, rateLimit } from './_redis.js';

const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-3.6-flash', 'gemini-2.5-flash'].filter(Boolean);
const MAX_TURNS = 30;
const MAX_TURN_CHARS = 2000;
const MAX_TOTAL_CHARS = 12000;

/** Rebuilds the conversation from plain text only; returns null if it is not a valid chat history. */
function cleanContents(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TURNS) return null;
  const out = [];
  let total = 0;
  for (const turn of raw) {
    if (!turn || (turn.role !== 'user' && turn.role !== 'model') || !Array.isArray(turn.parts)) return null;
    const text = turn.parts
      .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
      .join('')
      .slice(0, MAX_TURN_CHARS);
    if (!text.trim()) continue;
    total += text.length;
    out.push({ role: turn.role, parts: [{ text }] });
  }
  if (total > MAX_TOTAL_CHARS || out.length === 0) return null;
  // Gemini expects the conversation to start and end with the visitor.
  if (out[0].role !== 'user' || out[out.length - 1].role !== 'user') return null;
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'Chat is not configured' });
    return;
  }

  const contents = cleanContents((req.body || {}).contents);
  if (!contents) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }

  // 20 messages per 10 minutes per visitor, 200 per day: plenty for a real conversation.
  const ip = clientIp(req);
  if (!(await rateLimit('chat10m', ip, 20, 600)) || !(await rateLimit('chatday', ip, 200, 86400))) {
    res.status(429).json({ error: 'Too many messages. Please try again in a few minutes.' });
    return;
  }

  const body = {
    system_instruction: { parts: [{ text: SITE_KNOWLEDGE }] },
    contents,
    generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
  };

  let lastErr = 'No response from Gemini';
  for (const model of MODELS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25000),
        }
      );
      if (!r.ok) {
        lastErr = `Gemini error ${r.status}`;
        continue;
      }
      const data = await r.json();
      const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      if (text) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).json({ text });
        return;
      }
    } catch {
      lastErr = 'Network error';
    }
  }
  res.status(502).json({ error: lastErr });
}
