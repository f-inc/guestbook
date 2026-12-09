"use client";
import { guestbookFrontendRelease } from "./release";
import { createContext, useContext, useMemo, useCallback, type AnchorHTMLAttributes, type ReactNode } from "react";

export type GuestbookRequest = (input: string, init?: RequestInit) => Promise<Response>;
export type GuestbookHost = {
  /** Receives logical /api/... paths. The host owns authentication and authorization. */
  request?: GuestbookRequest;
  basePath?: string;
  storagePrefix?: string;
  logoUrl?: string;
  organizationLabel?: string;
  requests?: { endpoint: string; summary?: (request: any) => { title: string; organizer?: string; date?: string; icon?: ReactNode; meta?: string[] }; renderDetail?: (request: any) => ReactNode };
  statusDefaultMessage?: (status: string, events: readonly ({ title?: string | null } | null | undefined)[]) => string;
  liveUpdates?: boolean;
  notifications?: ReactNode;
  accessGate?: ReactNode;
  settingsFooter?: ReactNode;
  portalContainer?: () => HTMLElement;
  onRequestSeen?: (id: string) => Promise<void>;
};
export function guestbookPath(basePath: string, path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const base = basePath.replace(/\/$/, "");
  if (!base) return path;
  if (!/^\/[a-z0-9/_-]+$/i.test(base)) throw Error("Invalid Guestbook base path.");
  return path === base || path.startsWith(base + "/") || path.startsWith(base + "?") ? path : base + (path === "/" ? "" : path);
}
export function guestbookStorageKey(prefix: string, key: string): string {
  if (!/^[a-z0-9._-]+$/i.test(prefix)) throw Error("Invalid Guestbook storage namespace.");
  return prefix + "." + key.replace(/^guestbook\./, "");
}
export async function requestGuestbook(host: GuestbookHost, key: string, input: string, init: RequestInit = {}) {
  if (!input.startsWith("/api/") || /[%\\]/.test(input.split("?")[0])) throw Error("Invalid Guestbook request.");
  const headers = new Headers(init.headers);
  if (host.request) {
    headers.delete("x-guestbook-key");
    headers.delete("x-guestbook-session-key");
    return host.request(input, { ...init, headers });
  }
  if (key) headers.set("x-guestbook-key", key);
  return globalThis.fetch(input, { ...init, headers });
}
const Context = createContext<GuestbookHost>({});
export function GuestbookProvider({ host, children }: { host: GuestbookHost; children: ReactNode }) {
  return <Context.Provider value={host}><section className="guestbook-surface" data-guestbook-root data-guestbook-version={guestbookFrontendRelease.version} data-guestbook-source={guestbookFrontendRelease.sourceCommit}>{children}</section></Context.Provider>;
}
export function useGuestbookHost() {
  const host = useContext(Context);
  return useMemo(() => ({ ...host,
    path: (path: string) => guestbookPath(host.basePath ?? "", path),
    storageKey: (key: string) => guestbookStorageKey(host.storagePrefix ?? "guestbook", key),
    portal: () => host.portalContainer?.() ?? document.body,
  }), [host]);
}
export function useGuestbookRequest() {
  const host = useGuestbookHost();
  return useCallback((input: string, init?: RequestInit) => requestGuestbook(host, "", input, init), [host]);
}
export function GuestbookLink({ href = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const host = useGuestbookHost();
  return <a {...props} href={host.path(href)} />;
}
export function GuestbookAccessGate({ error, retry }: { error?: string; retry?: () => void }) {
  const host = useGuestbookHost();
  return host.accessGate ?? <main role="status"><h1>Guestbook</h1><p>{error || "Sign in through your application to use Guestbook."}</p>{retry && <button type="button" onClick={retry}>Try again</button>}</main>;
}
