// Session management for tracking user sessions across browser refreshes
export function getSessionId(): string {
  let sessionId = localStorage.getItem('compression-session-id');
  
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem('compression-session-id', sessionId);
  }
  
  return sessionId;
}

export function clearSession(): void {
  localStorage.removeItem('compression-session-id');
}