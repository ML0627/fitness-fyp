import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '../../services/firebaseConfig';
import { loadSession, logout, SessionResult } from '../../services/authServices';

export function useRestoreSession() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Extract<SessionResult, { ok: true }> | null>(null);

  useEffect(() => {
    let handled = false;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (handled) return; // only the initial check; login/signup navigate themselves
      handled = true;
      if (fbUser) {
        try {
          const result = await loadSession(fbUser);
          if (result.ok) setSession(result);
          else await logout();
        } catch {
          // offline etc.: fall back to Welcome
        }
      }
      setReady(true);
    });
    return unsub;
  }, []);

  return { ready, session };
}