import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, ExternalLink } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { universityInfo } from '@/data/university';

/** Answers used when the chat service is not configured or cannot be reached. */
function offlineReply(q: string): string {
  const lower = q.toLowerCase();
  if (lower.includes('nursing')) return 'AVIU offers Bachelor of Nursing Science and Nursing Sciences – Completion under the Faculty of Nursing & Health Sciences (NCHE-aligned). See LINK:/study and LINK:/admissions/entry-requirements.';
  if (lower.includes('apply') || lower.includes('admission')) return 'Apply for January, May or August intake. Steps: choose a programme, check entry requirements, submit documents. Start at LINK:/admissions/how-to-apply or use Apply on the site.';
  if (lower.includes('fee') || lower.includes('tuition')) return 'Published fee schedules are coming soon. Contact Admissions or the Bursar via LINK:/contact for current guidance. Do not rely on unofficial figures.';
  if (lower.includes('campus') || lower.includes('map') || lower.includes('nabweru')) return `Campus is at ${universityInfo.address}. Map: LINK:/map · Visitors: LINK:/visitors · Open days: LINK:/open-days.`;
  if (lower.includes('phd') || lower.includes('research')) return 'Research covers technology, health, education and entrepreneurship. PhD programmes are coming soon. LINK:/research · LINK:/research/phd-opportunities.';
  return 'Programmes are on LINK:/study · admissions LINK:/admissions · contact LINK:/contact · fees LINK:/fees.';
}

type Msg = { role: 'user' | 'model'; text: string };

function extractLink(text: string): string | null {
  const m = text.match(/LINK:(\/[a-z0-9\-/]+)/i);
  return m ? m[1] : null;
}

export function GeminiChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'model',
      text: 'Welcome to AVIU. Ask about programmes, admissions (January / May / August), campus at Nabweru, research, student life, or policies. I can point you to the right page.',
    },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { navigate } = useRouter();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async () => {
    const q = input.trim();
    if (!q || busy) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setBusy(true);

    try {
      // The Gemini key and the assistant's instructions stay on the server: /api/chat (api/chat.js)
      // calls Gemini for us. Keep the history inside the limits api/chat.js accepts (30 turns, ~12 kB), starting with a user turn.
      const history = [...messages.slice(1), { role: 'user' as const, text: q }].slice(-20);
      const contents = history
        .map((msg) => ({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.text.slice(0, 1500) }] }))
        .filter((c, i, all) => all.findIndex((x) => x.role === 'user') <= i);
      while (JSON.stringify(contents).length > 11000 && contents.length > 1) contents.shift();

      let text = '';
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents }),
        });
        if (res.ok) {
          const data = (await res.json()) as { text?: string };
          text = data.text || '';
        }
      } catch {
        // network error: fall through to the offline answers below
      }
      setMessages((m) => [...m, { role: 'model', text: text || offlineReply(q) }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: 'model',
          text: `Sorry — I hit an error (${e instanceof Error ? e.message : 'unknown'}). You can still browse LINK:/study or contact LINK:/contact.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const openPage = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="aviu-chat-fab"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close chat' : 'Open AVIU assistant'}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <div className="aviu-chat-panel" role="dialog" aria-label="AVIU assistant">
          <div className="aviu-chat-header">
            <div>
              <strong>AVIU Assistant</strong>
              <span>Programmes · Admissions · Campus</span>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="aviu-chat-messages">
            {messages.map((msg, i) => {
              const link = extractLink(msg.text);
              const clean = msg.text.replace(/\s*LINK:\/[a-z0-9\-/]+/gi, '').trim();
              return (
                <div key={i} className={`aviu-chat-bubble ${msg.role}`}>
                  <p>{clean}</p>
                  {link && (
                    <button type="button" className="aviu-chat-link" onClick={() => openPage(link)}>
                      Open page {link} <ExternalLink size={12} />
                    </button>
                  )}
                </div>
              );
            })}
            {busy && (
              <div className="aviu-chat-bubble model">
                <Loader2 size={16} className="spin" /> Thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          <div className="aviu-chat-quick">
            {[
              ['Programmes', '/study'],
              ['Apply', '/admissions/how-to-apply'],
              ['Fees', '/fees'],
              ['Contact', '/contact'],
            ].map(([label, path]) => (
              <button key={path} type="button" onClick={() => openPage(path)}>
                {label}
              </button>
            ))}
          </div>
          <form
            className="aviu-chat-input"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about AVIU…"
              aria-label="Message"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
