export const SESSION_SIDEBAR_COLLAPSED_STORAGE_KEY = 'multi-ai-chat:session-sidebar-collapsed:v1';
export const SESSION_SIDEBAR_WIDTH_STORAGE_KEY = 'multi-ai-chat:session-sidebar-width:v1';

export const DEFAULT_SESSION_SIDEBAR_WIDTH = 192;
export const MIN_SESSION_SIDEBAR_WIDTH = 160;
export const MAX_SESSION_SIDEBAR_WIDTH = 420;

export interface SessionSidebarPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSessionSidebarCollapsed(storage: SessionSidebarPreferenceStorage | undefined = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(SESSION_SIDEBAR_COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSessionSidebarCollapsed(
  collapsed: boolean,
  storage: SessionSidebarPreferenceStorage | undefined = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SESSION_SIDEBAR_COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}

export function clampSessionSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_SESSION_SIDEBAR_WIDTH;
  return Math.min(MAX_SESSION_SIDEBAR_WIDTH, Math.max(MIN_SESSION_SIDEBAR_WIDTH, Math.round(width)));
}

export function loadSessionSidebarWidth(
  storage: SessionSidebarPreferenceStorage | undefined = defaultStorage(),
): number {
  if (!storage) return DEFAULT_SESSION_SIDEBAR_WIDTH;
  try {
    const stored = storage.getItem(SESSION_SIDEBAR_WIDTH_STORAGE_KEY);
    if (stored === null) return DEFAULT_SESSION_SIDEBAR_WIDTH;
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? clampSessionSidebarWidth(parsed) : DEFAULT_SESSION_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SESSION_SIDEBAR_WIDTH;
  }
}

export function saveSessionSidebarWidth(
  width: number,
  storage: SessionSidebarPreferenceStorage | undefined = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SESSION_SIDEBAR_WIDTH_STORAGE_KEY, String(clampSessionSidebarWidth(width)));
    return true;
  } catch {
    return false;
  }
}

function defaultStorage(): SessionSidebarPreferenceStorage | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}
