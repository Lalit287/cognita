import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import {
  DoubtsApi,
  type DoubtThreadSummary,
  type DoubtReplyNode,
  type DoubtThreadDetail
} from "../../api/doubts";
import { Button } from "../../components/ui/button";
import { MarginRail } from "../../components/ui/MarginRail";
import { cn } from "../../utils/cn";
import {
  Hash,
  MessageCircle,
  Search,
  Filter,
  CheckCircle2,
  SendHorizonal,
  Loader2,
  XCircle,
  Trash2,
  Plus,
  Clock,
  ChevronDown,
  ChevronUp,
  Reply,
  User,
} from "lucide-react";

/* ─────────────── helpers ─────────────── */

const formatContentToHtml = (content: string) => {
  let html = content;
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/`(.+?)`/g, '<code class="rounded bg-slate-800 px-1 py-0.5 text-sky-300">$1</code>');
  html = html.replace(/\n/g, "<br/>");
  return html;
};

const timeAgo = (date: string) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
};

const statusLabel: Record<string, string> = {
  open: "Open",
  resolved: "Resolved",
  closed: "Closed"
};

const formatTimestamp = (date: string) =>
  new Date(date).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

function findBestAnswerId(nodes: DoubtReplyNode[]): string | null {
  for (const node of nodes) {
    if (node.role === "teacher") return node._id;
    if (node.children?.length) {
      const found = findBestAnswerId(node.children);
      if (found) return found;
    }
  }
  return null;
}

/* ─────────────── Avatar ─────────────── */

const Avatar: React.FC<{ name: string; role: "student" | "teacher"; size?: "sm" | "md" }> = ({
  name,
  size = "sm",
}) => {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const dim = size === "sm" ? "h-6 w-6 text-[9px]" : "h-8 w-8 text-[10px]";
  return (
    <div
      className={cn(
        "flex-shrink-0 border border-ledger-line bg-surface flex items-center justify-center font-data font-medium text-foreground",
        dim
      )}
    >
      {initials}
    </div>
  );
};

/* ─────────────── Interface ─────────────── */

interface Pagination {
  page: number;
  pages: number;
  total: number;
}

/* ─────────────── ReplyTree ─────────────── */

const ReplyNode: React.FC<{
  node: DoubtReplyNode;
  depth: number;
  bestAnswerId: string | null;
  threadResolved: boolean;
}> = ({ node, depth, bestAnswerId, threadResolved }) => {
  const [collapsed, setCollapsed] = React.useState(false);
  const hasChildren = node.children && node.children.length > 0;
  const isBestAnswer = node._id === bestAnswerId && threadResolved;
  const indent = depth * 16;

  return (
    <div className="relative">
      {depth > 0 && (
        <div
          className="absolute top-0 bottom-0 w-px bg-ledger-line"
          style={{ left: `${indent + 10}px` }}
        />
      )}

      <div className="ledger-row" style={{ paddingLeft: indent }}>
        <MarginRail
          riskLevel={node.role === "teacher" ? "LOW" : undefined}
          status={isBestAnswer ? "resolved" : "open"}
        />
        <div className="flex-1 px-3 py-2.5 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-[11px] font-medium text-foreground">
              {node.createdBy?.name ?? "Student"}
            </span>
            {node.role === "teacher" && (
              <span className="text-[9px] uppercase tracking-wider text-muted">
                Faculty
              </span>
            )}
            <span className="font-data text-[9px] text-muted">
              {formatTimestamp(node.createdAt)}
            </span>
            {isBestAnswer && (
              <span className="text-[9px] text-moss">Best answer</span>
            )}
            {hasChildren && (
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="ml-auto flex items-center gap-0.5 text-[9px] text-muted hover:text-foreground"
              >
                {collapsed ? <ChevronDown size={10} /> : <ChevronUp size={10} />}
                {node.children.length} {node.children.length === 1 ? "reply" : "replies"}
              </button>
            )}
          </div>
          <div
            className="text-[11px] leading-relaxed text-foreground"
            dangerouslySetInnerHTML={{
              __html: formatContentToHtml(node.content)
            }}
          />
        </div>
      </div>

      <AnimatePresence>
        {hasChildren && !collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {node.children.map((child) => (
              <ReplyNode
                key={child._id}
                node={child}
                depth={depth + 1}
                bestAnswerId={bestAnswerId}
                threadResolved={threadResolved}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ReplyTree: React.FC<{
  nodes: DoubtReplyNode[];
  threadStatus: string;
}> = ({ nodes, threadStatus }) => {
  const bestAnswerId = findBestAnswerId(nodes);
  const threadResolved = threadStatus === "resolved";

  return (
    <div>
      {nodes.map((node) => (
        <ReplyNode
          key={node._id}
          node={node}
          depth={0}
          bestAnswerId={bestAnswerId}
          threadResolved={threadResolved}
        />
      ))}
    </div>
  );
};

/* ─────────────── Thread Card ─────────────── */

const ThreadCard: React.FC<{
  thread: DoubtThreadSummary;
  isActive: boolean;
  onClick: () => void;
}> = ({ thread, isActive, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "ledger-row w-full text-left transition-colors",
        isActive && "bg-paper/30 dark:bg-ink/80"
      )}
    >
      <MarginRail
        riskLevel={
          thread.status === "closed"
            ? "HIGH"
            : thread.status === "resolved"
              ? "LOW"
              : "MEDIUM"
        }
        status={thread.status === "resolved" ? "resolved" : "open"}
      />
      <div className="flex flex-1 items-center gap-2 px-3 py-2.5 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5">
            {thread.isPinned && (
              <span className="text-[9px] text-brass uppercase tracking-wider">
                Pinned
              </span>
            )}
            <span className="text-[9px] text-muted uppercase tracking-wider">
              {statusLabel[thread.status] ?? "Open"}
            </span>
          </div>
          <p className="text-[11px] font-medium text-foreground truncate">
            {thread.title}
          </p>
          <div className="mt-0.5 flex items-center gap-2 font-data text-[9px] text-muted">
            <span>{thread.createdBy?.name ?? "Student"}</span>
            <span>·</span>
            <span>{thread.subject ?? "General"}</span>
            <span>·</span>
            <span>{formatTimestamp(thread.lastActivityAt)}</span>
          </div>
        </div>
        <span className="font-data text-[9px] text-muted shrink-0">
          {thread.replyCount}
        </span>
      </div>
    </button>
  );
};

/* ─────────────── Main Component ─────────────── */

export const DoubtDiscussionPage2: React.FC = () => {
  const { user } = useAuth();

  const [threads, setThreads] = React.useState<DoubtThreadSummary[]>([]);
  const [pagination, setPagination] = React.useState<Pagination>({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [activeThread, setActiveThread] = React.useState<DoubtThreadDetail | null>(null);
  const [loadingThreads, setLoadingThreads] = React.useState(true);
  const [loadingThread, setLoadingThread] = React.useState(false);
  const [composer, setComposer] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [subjectFilter, setSubjectFilter] = React.useState<string | "">("");
  const [showNewThread, setShowNewThread] = React.useState(false);
  const [newThreadTitle, setNewThreadTitle] = React.useState("");
  const [newThreadSubject, setNewThreadSubject] = React.useState("");
  const [newThreadBody, setNewThreadBody] = React.useState("");
  const [creatingThread, setCreatingThread] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);

  const repliesEndRef = React.useRef<HTMLDivElement>(null);

  const loadThreads = React.useCallback(
    (page = 1) => {
      setLoadingThreads(true);
      DoubtsApi.listThreads({ page, limit: 10, subject: subjectFilter || undefined })
        .then((res) => {
          setThreads(res.data.threads);
          setPagination({
            page: res.data.page,
            pages: res.data.pages,
            total: res.data.total,
          });
          if (!activeThread && res.data.threads[0]) {
            void loadThread(res.data.threads[0]._id);
          }
        })
        .finally(() => setLoadingThreads(false));
    },
    [activeThread, subjectFilter]
  );

  const loadThread = React.useCallback((id: string) => {
    setLoadingThread(true);
    DoubtsApi.getThread(id)
      .then((res) => {
        setActiveThread(res.data);
        setTimeout(() => repliesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      })
      .finally(() => setLoadingThread(false));
  }, []);

  React.useEffect(() => {
    loadThreads(1);
  }, [loadThreads]);

  const handleSend = async () => {
    if (!composer.trim() || !activeThread) return;
    setSending(true);
    try {
      await DoubtsApi.replyToThread(activeThread.thread._id, { content: composer });
      setComposer("");
      void loadThread(activeThread.thread._id);
    } finally {
      setSending(false);
    }
  };

  const handleCreateThread = async () => {
    if (!newThreadTitle.trim() || !newThreadBody.trim()) return;
    setCreatingThread(true);
    try {
      const res = await DoubtsApi.createThread({
        title: newThreadTitle,
        content: newThreadBody,
        subject: newThreadSubject || undefined,
      });
      setNewThreadTitle("");
      setNewThreadSubject("");
      setNewThreadBody("");
      setShowNewThread(false);
      setThreads((prev) => [res.data, ...prev]);
      void loadThread(res.data._id);
    } finally {
      setCreatingThread(false);
    }
  };

  const handleResolve = async () => {
    if (!activeThread) return;
    await DoubtsApi.markResolved(activeThread.thread._id);
    void loadThread(activeThread.thread._id);
    setThreads((prev) =>
      prev.map((t) =>
        t._id === activeThread.thread._id ? { ...t, status: "resolved" } : t
      )
    );
  };

  const handleClose = async () => {
    if (!activeThread) return;
    await DoubtsApi.closeThread(activeThread.thread._id);
    void loadThread(activeThread.thread._id);
    setThreads((prev) =>
      prev.map((t) =>
        t._id === activeThread.thread._id ? { ...t, status: "closed" } : t
      )
    );
  };

  const handleDelete = async () => {
    if (!activeThread) return;
    await DoubtsApi.deleteThread(activeThread.thread._id);
    setThreads((prev) => prev.filter((t) => t._id !== activeThread.thread._id));
    setActiveThread(null);
    setConfirmingDelete(false);
  };

  const filteredThreads = threads.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.subject ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const subjectOptions = Array.from(
    new Set(threads.map((t) => t.subject).filter(Boolean))
  ).sort();

  const activeStatus = activeThread
    ? statusLabel[activeThread.thread.status] ?? "Open"
    : null;

  return (
    <div className="grid h-[calc(100vh-96px)] gap-3 lg:grid-cols-[340px_1fr]">
      {/* Thread list */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="card-surface flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 border-b border-ledger-line px-4 py-3">
          <div>
            <p className="font-display text-[11px] font-medium text-foreground">
              Doubt threads
            </p>
            <p className="font-data text-[9px] text-muted">
              {pagination.total} threads
            </p>
          </div>
          <Button
            size="sm"
            className="h-7 px-2.5 text-[10px]"
            onClick={() => setShowNewThread(!showNewThread)}
          >
            <Plus size={12} className="mr-1" />
            New
          </Button>
        </div>

        <div className="flex gap-2 border-b border-ledger-line px-3 py-2">
          <div className="flex flex-1 items-center gap-2 border border-ledger-line px-2.5 py-1.5">
            <Search size={12} className="text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search threads"
              className="w-full bg-transparent text-[10px] text-foreground outline-none placeholder:text-muted"
            />
          </div>
          <div className="flex items-center gap-1 border border-ledger-line px-2 py-1.5">
            <Filter size={10} className="text-muted" />
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                void loadThreads(1);
              }}
              className="bg-transparent text-[10px] text-foreground outline-none"
            >
              <option value="">All</option>
              {subjectOptions.map((s) => (
                <option key={s as string} value={s as string}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* New Thread Composer */}
        <AnimatePresence>
          {showNewThread && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-b border-slate-800/30"
            >
              <div className="space-y-2 px-3 py-3">
                <p className="text-[10px] font-medium text-foreground">New thread</p>
                <input
                  value={newThreadTitle}
                  onChange={(e) => setNewThreadTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full border border-ledger-line bg-surface px-2.5 py-1.5 text-[10px] text-foreground outline-none focus:border-ink placeholder:text-muted"
                />
                <input
                  value={newThreadSubject}
                  onChange={(e) => setNewThreadSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full border border-ledger-line bg-surface px-2.5 py-1.5 text-[10px] text-foreground outline-none focus:border-ink placeholder:text-muted"
                />
                <textarea
                  value={newThreadBody}
                  onChange={(e) => setNewThreadBody(e.target.value)}
                  placeholder="Describe your doubt."
                  rows={3}
                  className="w-full border border-ledger-line bg-surface px-2.5 py-1.5 text-[10px] text-foreground outline-none focus:border-ink placeholder:text-muted resize-none"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 flex-1 text-[10px]"
                    onClick={() => void handleCreateThread()}
                    disabled={creatingThread || !newThreadTitle.trim() || !newThreadBody.trim()}
                  >
                    {creatingThread ? (
                      <Loader2 size={11} className="mr-1 animate-spin" />
                    ) : (
                      <SendHorizonal size={11} className="mr-1" />
                    )}
                    {creatingThread ? "Posting…" : "Post"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[10px]"
                    onClick={() => setShowNewThread(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Thread List */}
        <div className="flex-1 overflow-y-auto scroll-thin">
          {loadingThreads ? (
            <div>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="ledger-row">
                  <div className="w-5 border-r border-ledger-line" />
                  <div className="flex-1 px-4 py-3">
                    <div className="h-2.5 w-40 bg-ledger-line/40 animate-pulse rounded-full" />
                    <div className="mt-1.5 h-2 w-24 bg-ledger-line/30 animate-pulse rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-muted">
              No open threads in this section.
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {filteredThreads.map((t) => (
                <ThreadCard
                  key={t._id}
                  thread={t}
                  isActive={activeThread?.thread._id === t._id}
                  onClick={() => void loadThread(t._id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-ledger-line px-3 py-2">
            <span className="font-data text-[9px] text-muted">
              Page {pagination.page} / {pagination.pages}
            </span>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 rounded-md px-2 text-[9px]"
                disabled={pagination.page <= 1}
                onClick={() => loadThreads(pagination.page - 1)}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 rounded-md px-2 text-[9px]"
                disabled={pagination.page >= pagination.pages}
                onClick={() => loadThreads(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </motion.section>

      {/* ─── RIGHT PANEL: Thread Detail ─── */}
      <motion.section
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="card-surface flex flex-col overflow-hidden"
      >
        {activeThread ? (
          <>
            {/* Thread Header */}
            <div className="border-b border-ledger-line px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {activeThread.thread.status === "resolved" && (
                      <span className="font-data text-[8px] uppercase tracking-wider text-moss">
                        Resolved
                      </span>
                    )}
                    {activeThread.thread.status === "closed" && (
                      <span className="font-data text-[8px] uppercase tracking-wider text-grade-crimson">
                        Closed
                      </span>
                    )}
                    {activeThread.thread.status === "open" && (
                      <span className="font-data text-[8px] uppercase tracking-wider text-muted">
                        Open
                      </span>
                    )}
                    {activeThread.thread.subject && (
                      <span className="border border-ledger-line px-1.5 py-0.5 font-data text-[8px] text-muted">
                        {activeThread.thread.subject}
                      </span>
                    )}
                  </div>
                  <h2 className="text-sm font-medium text-foreground leading-snug">
                    {activeThread.thread.title}
                  </h2>
                  <div className="mt-1 flex items-center gap-2 font-data text-[9px] text-muted">
                    <span className="flex items-center gap-1">
                      <User size={9} />
                      {activeThread.thread.createdBy?.name ?? "Student"}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock size={9} />
                      {new Date(activeThread.thread.createdAt).toLocaleString()}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Reply size={9} />
                      {activeThread.replies.length} replies
                    </span>
                  </div>
                </div>

                {user?.role === "teacher" && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {activeThread.thread.status !== "resolved" &&
                      activeThread.thread.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[9px] text-moss hover:text-moss/80"
                          onClick={handleResolve}
                        >
                          <CheckCircle2 size={11} className="mr-1" />
                          Resolve
                        </Button>
                      )}
                    {activeThread.thread.status !== "closed" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-[9px] text-brass hover:text-brass/80"
                        onClick={handleClose}
                      >
                        <XCircle size={11} className="mr-1" />
                        Close
                      </Button>
                    )}
                    {confirmingDelete ? (
                      <div className="flex items-center gap-1.5 border border-grade-crimson/40 px-2.5 py-1">
                        <span className="font-data text-[9px] text-grade-crimson">Delete?</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-[9px] text-grade-crimson"
                          onClick={handleDelete}
                        >
                          Yes
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-[9px] text-muted"
                          onClick={() => setConfirmingDelete(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-[9px] text-grade-crimson hover:text-grade-crimson/80"
                        onClick={() => setConfirmingDelete(true)}
                      >
                        <Trash2 size={11} className="mr-1" />
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Replies Area */}
            <div className="flex-1 overflow-y-auto scroll-thin px-4 py-3">
              {loadingThread && (
                <div className="mb-3 flex items-center gap-2 border border-ledger-line px-3 py-2 text-[10px] text-muted">
                  <Loader2 size={12} className="animate-spin" />
                  Syncing replies…
                </div>
              )}
              {activeThread.replies.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted">
                  No replies yet. Write the first one.
                </div>
              ) : (
                <ReplyTree nodes={activeThread.replies} threadStatus={activeThread.thread.status} />
              )}
              <div ref={repliesEndRef} />
            </div>

            {/* Composer */}
            {activeThread.thread.status !== "closed" && (
              <div className="border-t border-ledger-line px-4 py-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <p className="mb-1.5 font-data text-[9px] text-muted">
                      Supports <code>**bold**</code> and <code>`code`</code> · Ctrl+Enter to send
                    </p>
                    <textarea
                      value={composer}
                      onChange={(e) => setComposer(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          void handleSend();
                        }
                      }}
                      placeholder="Write a reply."
                      rows={2}
                      className="w-full border border-ledger-line bg-surface px-3 py-2 text-[11px] text-foreground outline-none focus:border-ink placeholder:text-muted resize-none"
                    />
                  </div>
                  <Button
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={() => void handleSend()}
                    disabled={!composer.trim() || sending}
                  >
                    {sending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <SendHorizonal size={14} />
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-xs text-muted">Select a thread from the list.</p>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-[10px]"
              onClick={() => setShowNewThread(true)}
            >
              <Plus size={12} className="mr-1" />
              New thread
            </Button>
          </div>
        )}
      </motion.section>
    </div>
  );
};

