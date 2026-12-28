import { useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://aws-sbg-aimt-api.duckdns.org').replace(/\/+$/, '');

export default function RagChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Namaste! Events, attendance QR, ya quiz rules ke baare mein poochho.',
      sources: [],
    },
  ]);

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
        <div className="w-80 sm:w-96 rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
            <span className="text-sm font-semibold">AWS-SBG Assistant</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs px-2 py-1 rounded bg-slate-700 hover:bg-slate-600"
            >
              Close
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto p-3 space-y-3 text-sm">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block rounded-xl px-3 py-2 max-w-[85%] ${
                    m.role === 'user' ? 'bg-amber-500 text-slate-950 font-medium' : 'bg-slate-800 text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {m.sources.map((s, idx) => (
                      <span key={idx} className="text-[11px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                        {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400">Soch raha hai...</div>}
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 p-2.5 border-t border-slate-700 bg-slate-950">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about events or rules..."
              className="flex-1 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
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
