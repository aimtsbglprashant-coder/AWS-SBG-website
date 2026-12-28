import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as EventModule from '../models/Event.js';
import * as TeamModule from '../models/TeamMember.js';
import * as AchievementModule from '../models/Achievement.js';
import * as GalleryModule from '../models/Gallery.js';
import * as QuizModule from '../models/Quiz.js';
import * as SettingsModule from '../models/WebsiteSettings.js';
import { syncKnowledgeBase } from './ragSyncService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, '../rag/docs');

const MODELS = {
  Event: EventModule.default || EventModule.Event || null,
  TeamMember: TeamModule.default || TeamModule.TeamMember || null,
  Achievement: AchievementModule.default || AchievementModule.Achievement || null,
  GalleryAlbum: GalleryModule.default || GalleryModule.GalleryAlbum || null,
  Quiz: QuizModule.default || QuizModule.Quiz || null,
  WebsiteSettings: SettingsModule.default || SettingsModule.WebsiteSettings || null,
};

let timer = null;
let running = false;
let rerunQueued = false;
let started = false;
let docsWatcher = null;
const activeStreams = new Map();

async function runSync(reason = 'manual') {
  if (running) {
    rerunQueued = true;
    return;
  }
  running = true;
  try {
    const result = await syncKnowledgeBase(MODELS, DOCS_DIR);
    console.log(`[RAG AutoSync:${reason}]`, result);
  } catch (err) {
    console.error(`[RAG AutoSync:${reason}] failed:`, err?.message || err);
  } finally {
    running = false;
    if (rerunQueued) {
      rerunQueued = false;
      scheduleRagSync(2000, 'queued');
    }
  }
}

export function scheduleRagSync(delayMs = 3000, reason = 'debounced') {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void runSync(reason);
  }, delayMs);
}

function watchModel(name, Model) {
  if (!Model || typeof Model.watch !== 'function') return;
  try {
    const stream = Model.watch([], { fullDocument: 'updateLookup' });
    activeStreams.set(name, stream);
    stream.on('change', (change) => {
      scheduleRagSync(3000, `db:${name}:${change.operationType}`);
    });
    stream.on('error', (err) => {
      console.warn(`[RAG AutoSync] ${name} stream error, retrying in 30s:`, err?.message || err);
      activeStreams.delete(name);
      setTimeout(() => watchModel(name, Model), 30000);
    });
    console.log(`[RAG AutoSync] Watching MongoDB ${name}`);
  } catch (err) {
    console.warn(`[RAG AutoSync] ${name} watch unavailable:`, err?.message || err);
  }
}

function startDocsWatcher() {
  if (!fs.existsSync(DOCS_DIR)) return;
  try {
    docsWatcher = fs.watch(DOCS_DIR, { persistent: false }, (_eventType, filename) => {
      if (!filename || String(filename).endsWith('.md')) {
        scheduleRagSync(3000, `doc:${filename || 'change'}`);
      }
    });
    console.log('[RAG AutoSync] Watching docs folder:', DOCS_DIR);
  } catch (err) {
    console.warn('[RAG AutoSync] Docs watcher unavailable:', err?.message || err);
  }
}

export function startRagAutoSync() {
  if (started) return;
  started = true;
  scheduleRagSync(2000, 'boot');
  for (const [name, Model] of Object.entries(MODELS)) {
    watchModel(name, Model);
  }
  startDocsWatcher();
}
