import * as EventModule from '../models/Event.js';
import { answerWithRag, syncKnowledgeBase } from '../services/ragSyncService.js';

const Event = EventModule.default || EventModule.Event || null;

export async function ragChatController(req, res) {
  try {
    const { message } = req.body || {};
    const result = await answerWithRag(message);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'RAG chat failed' });
  }
}

export async function ragSyncController(req, res) {
  try {
    const result = await syncKnowledgeBase(Event);
    return res.json({ ok: true, ...result });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'RAG sync failed' });
  }
}
