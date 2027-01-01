// Seat and host tokens live in localStorage so a refresh rejoins the same seat.
export const store = {
  get(key: string): string | undefined {
    try { return localStorage.getItem(key) ?? undefined; } catch { return undefined; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* private mode: no rejoin after refresh */ }
  },
  del(key: string) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};
export const hostKey = (code: string) => `mq-host-${code}`;
export const playerKey = (code: string) => `mq-player-${code}`;
