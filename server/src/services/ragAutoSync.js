import * as EventModule from '../models/Event.js';
import { syncKnowledgeBase } from './ragSyncService.js';

const Event = EventModule.default || EventModule.Event || null;

let timer = null;
let running = false;
let rerunQueued = false;

async function runSync() {
  if (running) {
    rerunQueued = true;
    return;
  }
  running = true;
  try {
    const result = await syncKnowledgeBase(Event);
    console.log('[RAG AutoSync] synced:', result);
  } catch (err) {
    console.error('[RAG AutoSync] failed:', err?.message || err);
  } finally {
    running = false;
    if (rerunQueued) {
      rerunQueued = false;
      scheduleRagSync(2000);
    }
  }
}

export function scheduleRagSync(delayMs = 5000) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void runSync();
  }, delayMs);
}