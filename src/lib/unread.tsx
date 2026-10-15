import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, unwrap } from "./api";
import { useAuth } from "./auth";

/** Unread notifications, polled once a minute and shared by the tab bar and the home bell. */
const UnreadContext = createContext<{ unread: number; refresh: () => void; clear: () => void }>({ unread: 0, refresh: () => {}, clear: () => {} });

export function UnreadProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  const refresh = useCallback(() => {
    api("/notifications/unread-count/")
      .then((b) => setUnread(Number(unwrap<{ unread?: number }>(b)?.unread ?? 0)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, [user, refresh]);

  return <UnreadContext.Provider value={{ unread, refresh, clear: () => setUnread(0) }}>{children}</UnreadContext.Provider>;
}

export const useUnread = () => useContext(UnreadContext);
