"use client";
import { useGuestbookHost, guestbookStorageKey } from "./runtime";

import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LUMA_SESSION_UPDATED_EVENT, OPEN_LUMA_SETTINGS_EVENT, LUMA_SESSION_STORAGE_KEY, addBrowserLumaSession } from "../../../app/luma-session";
import {
  connectionCheckFailed, LUMA_NOTIFICATIONS_STORAGE_KEY, readLumaNotifications, reconcileLumaNotifications,
  type ConnectionNotification, type LumaConnection,
} from "../../../app/luma-notifications";

export function useLumaConnectionNotifications(request: (input: string, init?: RequestInit) => Promise<Response>, options: { pollIntervalMs?: number; checkOnFocus?: boolean; storagePrefix?: string } = {}) {
  const host = useGuestbookHost();
  const requestRef = useRef(request);
  requestRef.current = request;
  const active = useRef(true);
  const abort = useRef<AbortController | null>(null);
  const storagePrefix = options.storagePrefix ?? host.storagePrefix ?? "guestbook";
  const storageKey = (key: string) => guestbookStorageKey(storagePrefix, key);
  const [connection, setConnection] = useState<LumaConnection | null>(null);
  const [notifications, setNotifications] = useState<ConnectionNotification[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);
  const inFlight = useRef(false);
  const checkPending = useRef(false);

  const updateNotifications = (update: (previous: ConnectionNotification[]) => ConnectionNotification[]) => {
    setNotifications((previous) => {
      const next = update(previous);
      try { window.localStorage.setItem(storageKey(LUMA_NOTIFICATIONS_STORAGE_KEY), JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const check = async () => {
    if (inFlight.current) { checkPending.current = true; return; }
    inFlight.current = true;
    setChecking(true);
    try {
      abort.current = new AbortController();
      const headers = new Headers();
      addBrowserLumaSession(headers, "/api/luma/connection", window.location.origin, window.localStorage.getItem(storageKey(LUMA_SESSION_STORAGE_KEY)) || "");
      const response = await requestRef.current("/api/luma/connection", { headers, cache: "no-store", signal: AbortSignal.any([abort.current.signal, AbortSignal.timeout(15_000)]) });
      if (!response.ok) throw new Error("Connection check failed");
      const data = await response.json() as LumaConnection;
      if (!active.current) return;
      setConnection(data);
      setError(false);
      updateNotifications((previous) => reconcileLumaNotifications(previous, data));
    } catch {
      if (!active.current) return;
      setError(true);
      updateNotifications((previous) => previous.some((item) => item.id === connectionCheckFailed.id)
        ? previous : [...previous, connectionCheckFailed]);
    } finally {
      inFlight.current = false;
      if (active.current) setChecking(false);
      if (active.current && checkPending.current) { checkPending.current = false; void check(); }
    }
  };

  useEffect(() => {
    active.current = true;
    try { setNotifications(readLumaNotifications(window.localStorage.getItem(storageKey(LUMA_NOTIFICATIONS_STORAGE_KEY)))); } catch {}
    void check();
    const refreshIfVisible = () => { if (document.visibilityState === "visible") void check(); };
    const interval = options.pollIntervalMs ? window.setInterval(refreshIfVisible, Math.max(10_000, options.pollIntervalMs)) : undefined;
    if (options.checkOnFocus) window.addEventListener("focus", refreshIfVisible);
    window.addEventListener(LUMA_SESSION_UPDATED_EVENT, refreshIfVisible);
    return () => {
      active.current = false;
      abort.current?.abort();
      if (interval !== undefined) window.clearInterval(interval);
      if (options.checkOnFocus) window.removeEventListener("focus", refreshIfVisible);
      window.removeEventListener(LUMA_SESSION_UPDATED_EVENT, refreshIfVisible);
    };
  }, [options.pollIntervalMs, options.checkOnFocus, storagePrefix]);

  return { connection, notifications, checking, error, check };
}

export function LumaConnectionStatus({ request }: { request: (input: string, init?: RequestInit) => Promise<Response> }) {
  const panelRef = useRef<HTMLDetailsElement>(null);
  const { connection, notifications, checking, error, check } = useLumaConnectionNotifications(request);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && panelRef.current?.open) { panelRef.current.open = false; panelRef.current.querySelector("summary")?.focus(); }
    };
    const onPointer = (event: PointerEvent) => { if (panelRef.current && !panelRef.current.contains(event.target as Node)) panelRef.current.open = false; };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, []);
  return (
    <details className="luma-connection" ref={panelRef}>
      <summary className="button notification-bell" aria-label={`Notifications, ${notifications.length} unresolved`} title="Notifications">
        <Bell size={20} aria-hidden="true" />
        {notifications.length ? <span className="notification-badge" aria-hidden="true">{notifications.length}</span> : null}
      </summary>
      <span className="sr-only" role="status">{notifications.length} unresolved notifications</span>
      <section className="luma-connection-panel" aria-label="Notifications">
        <div className="notification-panel-heading"><strong>Notifications</strong><span>{notifications.length}</span></div>
        {notifications.length ? <ul className="notification-list">
          {notifications.map((notification) => <li key={notification.id} className="notification-item">
            <strong>{notification.title}</strong>
            <p>{notification.message}</p>
            {notification.id !== "luma-check" ? <button className="button" type="button" onClick={() => {
              if (panelRef.current) panelRef.current.open = false;
              window.dispatchEvent(new Event(OPEN_LUMA_SETTINGS_EVENT));
            }}>Update session</button> : null}
            <span className="notification-persistent">Stays here until resolved</span>
          </li>)}
        </ul> : <p>{checking ? "Checking for notifications…" : "You’re all caught up."}</p>}
        <div className="notification-panel-footer">
          {connection ? <p>Last checked {new Date(connection.checkedAt).toLocaleTimeString()}{error ? " · Latest check failed" : ""}</p> : null}
          <button className="button" type="button" onClick={() => void check()} disabled={checking}>{checking ? "Checking…" : "Check again"}</button>
        </div>
      </section>
    </details>
  );
}
