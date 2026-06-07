'use client';

// Generate session_id — same logic as olo useWaAuth.ts
export function getOrCreateSession(): string {
  const key = 'wa_session';
  let sid = localStorage.getItem(key);
  if (!sid || sid.length < 6) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(key, sid);
  }
  return sid;
}

export function clearSession() {
  localStorage.removeItem('wa_session');
}
