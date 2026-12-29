import { useEffect, useRef, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://aws-sbg-aimt-api.duckdns.org').replace(/\/+$/, '');

function renderInline(text) {
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  const parts = String(text || '').split(pattern);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 underline underline-offset-2 hover:text-amber-300 break-words [overflow-wrap:anywhere]"
        >
          {linkMatch[1]}
        </a>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

function FormattedMessage({ text }) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (/^([-•*]|\d+\.)\s+/.test(line)) {
      listItems.push(line.replace(/^([-•*]|\d+\.)\s+/, ''));
    } else {
      flushList();
      blocks.push({ type: 'p', text: line });
    }
  }
  flushList();

  return (
    <div className="space-y-2.5 leading-relaxed break-words [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        if (block.type === 'list') {
          return (
            <ul key={i} className="space-y-1.5 pl-4 list-disc marker:text-amber-400">
              {block.items.map((item, idx) => (
                <li key={idx} className="break-words [overflow-wrap:anywhere]">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="break-words [overflow-wrap:anywhere]">
            {renderInline(block.text)}
          </p>
        );
      })}
    </div>
  );
}

export default function RagChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Namaste! **AWS-SBG** ke events, team, achievements, gallery, quizzes, ya attendance QR ke baare mein kuch bhi poochho.',
      sources: [],
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  async function sendMessage(e) {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q, sources: [] }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/rag/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json().catch(() => ({}));
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer || data.error || 'Jawab nahi mil paya.',
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Network error. Thodi der baad try karo.', sources: [] },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[min(92vw,24rem)] sm:w-[26rem] rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700 shrink-0">
            <span className="text-sm font-semibold">AWS-SBG Assistant</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs px-2 py-1 rounded bg-slate-700 hover:bg-slate-600"
            >
              Close
            </button>
          </div>

          <div className="flex-1 min-h-0 max-h-96 overflow-y-auto overflow-x-hidden p-3 space-y-3 text-sm">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`rounded-xl px-3.5 py-2.5 max-w-[90%] overflow-hidden break-words [overflow-wrap:anywhere] ${
                    m.role === 'user'
                      ? 'bg-amber-500 text-slate-950 font-medium whitespace-pre-wrap'
                      : 'bg-slate-800 text-slate-100 border border-slate-700/60'
                  }`}
                >
                  {m.role === 'user' ? m.text : <FormattedMessage text={m.text} />}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 max-w-[90%]">
                    {m.sources.map((s, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 break-words [overflow-wrap:anywhere]"
                      >
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400">Soch raha hai...</div>}
            <div ref={endRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 p-2.5 border-t border-slate-700 bg-slate-950 shrink-0">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about events, team, or rules..."
              className="flex-1 min-w-0 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-xl hover:bg-amber-400"
        >
          Ask AI
        </button>
      )}
    </div>
  );
}