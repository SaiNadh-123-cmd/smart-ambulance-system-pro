// Firebase configuration with localStorage simulation fallback
// Replace the values below with your real Firebase project config

import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, update, onValue, push, get, DatabaseReference } from 'firebase/database';
import type { EmergencySession, ChatMessage, ClearanceAction } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if Firebase is properly configured
const isFirebaseConfigured = firebaseConfig.databaseURL && 
  firebaseConfig.databaseURL !== 'placeholder' &&
  firebaseConfig.apiKey !== 'placeholder';

let db: ReturnType<typeof getDatabase> | null = null;

if (isFirebaseConfigured && getApps().length === 0) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
  } catch (e) {
    console.warn('Firebase init failed, using localStorage simulation:', e);
  }
}

// ── LocalStorage Simulation (used when Firebase is not configured) ──
const LS_SESSIONS_KEY = 'ams_sessions';
const LS_MESSAGES_KEY = 'ams_messages';

function lsGetSessions(): Record<string, EmergencySession> {
  try { return JSON.parse(localStorage.getItem(LS_SESSIONS_KEY) || '{}'); }
  catch { return {}; }
}
function lsSaveSessions(sessions: Record<string, EmergencySession>) {
  localStorage.setItem(LS_SESSIONS_KEY, JSON.stringify(sessions));
}
function lsGetMessages(): Record<string, ChatMessage[]> {
  try { return JSON.parse(localStorage.getItem(LS_MESSAGES_KEY) || '{}'); }
  catch { return {}; }
}
function lsSaveMessages(messages: Record<string, ChatMessage[]>) {
  localStorage.setItem(LS_MESSAGES_KEY, JSON.stringify(messages));
}

// ── Public API ──

export async function createSession(session: EmergencySession): Promise<void> {
  if (db) {
    const sessionRef: DatabaseReference = ref(db, `sessions/${session.id}`);
    await set(sessionRef, session);
  } else {
    const sessions = lsGetSessions();
    sessions[session.id] = session;
    lsSaveSessions(sessions);
    window.dispatchEvent(new CustomEvent('ams_session_update', { detail: sessions }));
  }
}

export async function updateSession(sessionId: string, updates: Partial<EmergencySession>): Promise<void> {
  if (db) {
    const sessionRef: DatabaseReference = ref(db, `sessions/${sessionId}`);
    await update(sessionRef, updates);
  } else {
    const sessions = lsGetSessions();
    if (sessions[sessionId]) {
      sessions[sessionId] = { ...sessions[sessionId], ...updates };
      lsSaveSessions(sessions);
      window.dispatchEvent(new CustomEvent('ams_session_update', { detail: sessions }));
    }
  }
}

export async function getSession(sessionId: string): Promise<EmergencySession | null> {
  if (db) {
    const sessionRef: DatabaseReference = ref(db, `sessions/${sessionId}`);
    const snap = await get(sessionRef);
    return snap.exists() ? snap.val() : null;
  } else {
    return lsGetSessions()[sessionId] || null;
  }
}

export function subscribeToSessions(callback: (sessions: Record<string, EmergencySession>) => void): () => void {
  if (db) {
    const sessionsRef: DatabaseReference = ref(db, 'sessions');
    const unsub = onValue(sessionsRef, (snap) => {
      callback(snap.val() || {});
    });
    return () => unsub();
  } else {
    const handler = (e: Event) => {
      callback((e as CustomEvent).detail);
    };
    window.addEventListener('ams_session_update', handler as EventListener);
    // Send initial data
    setTimeout(() => callback(lsGetSessions()), 50);
    return () => window.removeEventListener('ams_session_update', handler as EventListener);
  }
}

export async function sendChatMessage(sessionId: string, message: ChatMessage): Promise<void> {
  if (db) {
    const msgRef: DatabaseReference = ref(db, `messages/${sessionId}`);
    await push(msgRef, message);
  } else {
    const all = lsGetMessages();
    if (!all[sessionId]) all[sessionId] = [];
    all[sessionId].push(message);
    lsSaveMessages(all);
    window.dispatchEvent(new CustomEvent(`ams_msg_${sessionId}`, { detail: all[sessionId] }));
  }
}

export function subscribeToMessages(sessionId: string, callback: (msgs: ChatMessage[]) => void): () => void {
  if (db) {
    const msgRef: DatabaseReference = ref(db, `messages/${sessionId}`);
    const unsub = onValue(msgRef, (snap) => {
      const val = snap.val();
      callback(val ? Object.values(val) as ChatMessage[] : []);
    });
    return () => unsub();
  } else {
    const handler = (e: Event) => callback((e as CustomEvent).detail);
    window.addEventListener(`ams_msg_${sessionId}`, handler as EventListener);
    setTimeout(() => callback(lsGetMessages()[sessionId] || []), 50);
    return () => window.removeEventListener(`ams_msg_${sessionId}`, handler as EventListener);
  }
}

export async function addClearanceAction(sessionId: string, action: ClearanceAction): Promise<void> {
  const sessions = lsGetSessions();
  if (sessions[sessionId]) {
    if (!sessions[sessionId].clearanceActions) sessions[sessionId].clearanceActions = [];
    sessions[sessionId].clearanceActions.push(action);
    if (db) {
      const sessionRef: DatabaseReference = ref(db, `sessions/${sessionId}`);
      await update(sessionRef, { clearanceActions: sessions[sessionId].clearanceActions });
    } else {
      lsSaveSessions(sessions);
      window.dispatchEvent(new CustomEvent('ams_session_update', { detail: sessions }));
    }
  }
}

export { db };
