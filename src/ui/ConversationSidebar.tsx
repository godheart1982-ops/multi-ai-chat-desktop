import { useEffect, useRef, useState } from 'react';
import appIconUrl from '../assets/app-icon.svg';
import { AiSisterBrandMark } from './AiSisterTheme';
import { DEFAULT_CONVERSATION_SESSION_TITLE, type ConversationSession } from './conversationSessions';

export interface ConversationSidebarLabels {
  toggle: string;
  newConversation: string;
  history: string;
  empty: string;
  deleteConversation: string;
  confirmDeleteConversation: string;
  search: string;
  noResults: string;
  groupPinned: string;
  groupToday: string;
  groupYesterday: string;
  groupEarlier: string;
  rename: string;
  pin: string;
  unpin: string;
}

type GroupKey = 'pinned' | 'today' | 'yesterday' | 'earlier';

const GROUP_LABEL_KEYS: Record<GroupKey, keyof ConversationSidebarLabels> = {
  pinned: 'groupPinned',
  today: 'groupToday',
  yesterday: 'groupYesterday',
  earlier: 'groupEarlier',
};

const DAY_MS = 86_400_000;

// Sessions arrive pinned-first then most-recent-first, so one pass keeps the pinned group on top and
// the date groups in descending order. Kept as a plain call: at most 30 sessions, and the test
// harness's useMemo stub never recomputes.
function groupSessions(
  sessions: readonly ConversationSession[],
  query: string,
): { key: GroupKey; sessions: ConversationSession[] }[] {
  const normalizedQuery = query.trim().toLowerCase();
  const visible = normalizedQuery
    ? sessions.filter((session) => session.title.toLowerCase().includes(normalizedQuery))
    : sessions;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const buckets: { key: GroupKey; sessions: ConversationSession[] }[] = [];
  for (const session of visible) {
    const key = groupKeyFor(session, startOfToday.getTime());
    const last = buckets[buckets.length - 1];
    if (last && last.key === key) last.sessions.push(session);
    else buckets.push({ key, sessions: [session] });
  }
  return buckets;
}

function groupKeyFor(session: ConversationSession, startOfToday: number): GroupKey {
  if (session.pinned === true) return 'pinned';
  if (session.updatedAt >= startOfToday) return 'today';
  if (session.updatedAt >= startOfToday - DAY_MS) return 'yesterday';
  return 'earlier';
}

export function ConversationSidebar({
  collapsed,
  sessions,
  activeSessionId,
  disabled,
  labels,
  locale,
  width,
  searchInputRef,
  onToggle,
  onNewConversation,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onTogglePinSession,
}: {
  collapsed: boolean;
  sessions: readonly ConversationSession[];
  activeSessionId: string;
  disabled: boolean;
  labels: ConversationSidebarLabels;
  locale: string;
  width?: number;
  /** Mutable box the parent can read to focus the search box (Ctrl+K). */
  searchInputRef?: { current: HTMLInputElement | null };
  onToggle: () => void;
  onNewConversation: () => void;
  onSelectSession: (session: ConversationSession) => void;
  onDeleteSession: (session: ConversationSession) => void;
  onRenameSession?: (session: ConversationSession, title: string) => void;
  onTogglePinSession?: (session: ConversationSession) => void;
}) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | undefined>();
  const [query, setQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | undefined>();
  const [renameDraft, setRenameDraft] = useState('');
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (
      pendingDeleteId
      && (collapsed || disabled || !sessions.some((session) => session.id === pendingDeleteId))
    ) {
      setPendingDeleteId(undefined);
    }
  }, [collapsed, disabled, pendingDeleteId, sessions]);

  useEffect(() => {
    if (renamingId) renameInputRef.current?.focus();
  }, [renamingId]);

  const groups = groupSessions(sessions, query);

  const startRename = (session: ConversationSession) => {
    if (disabled || !onRenameSession) return;
    setPendingDeleteId(undefined);
    setRenamingId(session.id);
    setRenameDraft(session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? '' : session.title);
  };

  const commitRename = (session: ConversationSession) => {
    if (renamingId !== session.id) return;
    setRenamingId(undefined);
    const next = renameDraft.trim();
    if (next && next !== session.title) onRenameSession?.(session, next);
  };

  return (
    <nav
      aria-label={labels.history}
      className={`ai-sister-session-sidebar ${collapsed ? 'w-14' : width === undefined ? 'w-48' : 'shrink-0'} flex min-h-0 flex-col border-r border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900`}
      style={collapsed || width === undefined ? undefined : { width }}
    >
      <div className="flex items-center gap-2 border-b border-zinc-200 p-2 dark:border-zinc-800">
        <button
          type="button"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md hover:bg-white focus-visible:outline-offset-2 dark:hover:bg-zinc-800"
          aria-label={labels.toggle}
          title={labels.toggle}
          onClick={onToggle}
        >
          <img src={appIconUrl} alt="" className="default-brand-icon h-8 w-8" />
          <AiSisterBrandMark className="h-8 w-8" />
        </button>
        {!collapsed ? (
          <span className="min-w-0 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Multi-AI Chat
            <span className="ai-sister-only ai-sister-brand-subtitle">AI-Sister Edition</span>
          </span>
        ) : null}
      </div>

      <div className="p-2">
        <button
          type="button"
          className={`${collapsed ? 'grid h-9 w-9 place-items-center p-0' : 'flex w-full items-center gap-2 px-3 py-2'} rounded-md border border-sky-300 bg-white text-sm font-medium text-sky-800 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-800 dark:bg-zinc-950 dark:text-sky-200 dark:hover:bg-sky-950`}
          onClick={onNewConversation}
          disabled={disabled}
          aria-label={labels.newConversation}
          title={labels.newConversation}
        >
          <span className="text-lg leading-none" aria-hidden="true">＋</span>
          {!collapsed ? <span>{labels.newConversation}</span> : null}
        </button>
      </div>

      {!collapsed ? (
        <div className="flex min-h-0 flex-1 flex-col px-2 pb-2">
          <h2 className="px-1 pb-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{labels.history}</h2>
          {sessions.length > 0 ? (
            <input
              ref={(element) => {
                if (searchInputRef) searchInputRef.current = element;
              }}
              type="search"
              className="mb-2 w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.search}
              aria-label={labels.search}
            />
          ) : null}
          <div className="min-h-0 flex-1 overflow-auto">
            {sessions.length === 0 ? (
              <div className="px-2 py-3 text-xs text-zinc-500 dark:text-zinc-400">{labels.empty}</div>
            ) : groups.length === 0 ? (
              <div className="px-2 py-3 text-xs text-zinc-500 dark:text-zinc-400">{labels.noResults}</div>
            ) : (
              groups.map((group) => (
                <div key={group.key} className="mb-2">
                  <h3 className="px-1 pb-1 text-[0.625rem] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                    {labels[GROUP_LABEL_KEYS[group.key]]}
                  </h3>
                  <ol className="space-y-1">
                    {group.sessions.map((session) => (
                      <li key={session.id} className="group flex items-stretch gap-1">
                        {renamingId === session.id ? (
                          <input
                            ref={renameInputRef}
                            type="text"
                            className="min-w-0 flex-1 rounded-md border border-sky-400 bg-white px-2 py-2 text-xs outline-none dark:bg-zinc-950"
                            value={renameDraft}
                            aria-label={labels.rename}
                            onChange={(event) => setRenameDraft(event.target.value)}
                            onBlur={() => commitRename(session)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                commitRename(session);
                              } else if (event.key === 'Escape') {
                                event.preventDefault();
                                setRenamingId(undefined);
                              }
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            className={`min-w-0 flex-1 rounded-md px-2 py-2 text-left transition ${
                              session.id === activeSessionId
                                ? 'bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100'
                                : 'text-zinc-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800'
                            }`}
                            onClick={() => onSelectSession(session)}
                            onDoubleClick={() => startRename(session)}
                            disabled={disabled}
                            aria-current={session.id === activeSessionId ? 'page' : undefined}
                            title={onRenameSession ? labels.rename : undefined}
                          >
                            <span className="block truncate text-xs font-medium">
                              {session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? labels.newConversation : session.title}
                            </span>
                            <span className="mt-1 block text-[0.625rem] text-zinc-500 dark:text-zinc-400">
                              {new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(session.updatedAt)}
                            </span>
                          </button>
                        )}
                        {onTogglePinSession ? (
                          <button
                            type="button"
                            className={`shrink-0 rounded-md px-2 text-xs transition hover:bg-zinc-100 hover:text-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 ${
                              session.pinned === true
                                ? 'text-amber-500'
                                : 'text-zinc-400 opacity-0 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 dark:text-zinc-500'
                            }`}
                            aria-label={session.pinned === true ? labels.unpin : labels.pin}
                            title={session.pinned === true ? labels.unpin : labels.pin}
                            aria-pressed={session.pinned === true}
                            onClick={() => onTogglePinSession(session)}
                            disabled={disabled}
                          >
                            <span aria-hidden="true">{session.pinned === true ? '★' : '☆'}</span>
                          </button>
                        ) : null}
                        {pendingDeleteId === session.id ? (
                          <button
                            type="button"
                            className="shrink-0 rounded-md border border-red-300 px-2 text-[0.625rem] font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950"
                            onClick={() => {
                              setPendingDeleteId(undefined);
                              onDeleteSession(session);
                            }}
                            onBlur={() => setPendingDeleteId(undefined)}
                            disabled={disabled}
                            aria-label={labels.confirmDeleteConversation}
                            title={labels.confirmDeleteConversation}
                            autoFocus
                          >
                            {labels.confirmDeleteConversation}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="shrink-0 rounded-md px-2 text-xs text-zinc-400 opacity-0 transition hover:bg-red-50 hover:text-red-700 focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-500 dark:hover:bg-red-950 dark:hover:text-red-200"
                            onClick={() => setPendingDeleteId(session.id)}
                            disabled={disabled}
                            aria-label={labels.deleteConversation}
                            title={labels.deleteConversation}
                          >
                            <span aria-hidden="true">✕</span>
                          </button>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
