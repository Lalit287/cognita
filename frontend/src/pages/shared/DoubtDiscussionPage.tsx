import React from "react";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import {
  DoubtsApi,
  type DoubtThreadSummary,
  type DoubtThreadDetail,
  type DoubtReplyNode
} from "../../api/doubts";
import { Button } from "../../components/ui/button";
import { MarginRail } from "../../components/ui/MarginRail";
import { cn } from "../../utils/cn";
import {
  MessageCircle,
  Search,
  Filter,
  CheckCircle2,
  SendHorizonal,
  Loader2
} from "lucide-react";

interface FlatMessage {
  _id: string;
  content: string;
  createdAt: string;
  role: "student" | "teacher";
  authorName: string;
  isBestAnswer: boolean;
  parentReply: string | null;
}

const flattenReplies = (nodes: DoubtReplyNode[]): FlatMessage[] => {
  const result: FlatMessage[] = [];
  const recurse = (list: DoubtReplyNode[], parentId: string | null = null) => {
    list.forEach((n) => {
      result.push({
        _id: n._id,
        content: n.content,
        createdAt: n.createdAt,
        role: n.role,
        authorName: n.createdBy?.name ?? "User",
        isBestAnswer: Boolean(n.isBestAnswer),
        parentReply: parentId
      });
      if (n.children && n.children.length > 0) {
        recurse(n.children, n._id);
      }
    });
  };
  recurse(nodes);
  return result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
};

const formatContentToHtml = (content: string) => {
  let html = content;
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(
    /`(.+?)`/g,
    '<code class="rounded border border-ledger-line bg-surface px-1 font-data text-[10px]">$1</code>'
  );
  html = html.replace(/\n/g, "<br/>");
  return html;
};

export const DoubtDiscussionPage: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [threads, setThreads] = React.useState<DoubtThreadSummary[]>([]);
  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(null);
  const [activeThread, setActiveThread] = React.useState<DoubtThreadDetail | null>(null);
  const [loadingThreads, setLoadingThreads] = React.useState(true);
  const [loadingThread, setLoadingThread] = React.useState(false);
  const [composer, setComposer] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [subjectFilter, setSubjectFilter] = React.useState<string | undefined>(undefined);
  const [newThreadTitle, setNewThreadTitle] = React.useState("");
  const [newThreadSubject, setNewThreadSubject] = React.useState("");
  const [newThreadBody, setNewThreadBody] = React.useState("");
  const [showComposer, setShowComposer] = React.useState(false);
  const [creatingThread, setCreatingThread] = React.useState(false);
  const [typingUsers, setTypingUsers] = React.useState<string[]>([]);
  const [sending, setSending] = React.useState(false);

  const repliesEndRef = React.useRef<HTMLDivElement>(null);

  const loadThreadsList = React.useCallback(() => {
    let active = true;
    setLoadingThreads(true);
    DoubtsApi.listThreads()
      .then((res) => {
        if (!active) return;
        setThreads(res.data.threads);
        if (res.data.threads[0]) {
          setActiveThreadId(res.data.threads[0]._id);
          loadThread(res.data.threads[0]._id);
        }
      })
      .finally(() => active && setLoadingThreads(false));
    return () => { active = false; };
  }, []);

  React.useEffect(() => {
    loadThreadsList();
  }, [loadThreadsList]);

  React.useEffect(() => {
    if (!socket) return;

    const onThreadCreated = () => {
      loadThreadsList();
    };
    const onThreadUpdated = () => {
      loadThreadsList();
    };
    const onTyping = (payload: { threadId: string; userName: string }) => {
      if (!activeThreadId || payload.threadId !== activeThreadId) return;
      setTypingUsers((prev) => {
        if (prev.includes(payload.userName)) return prev;
        return [...prev, payload.userName];
      });
      setTimeout(() => {
        setTypingUsers((prev) => prev.filter((n) => n !== payload.userName));
      }, 2000);
    };

    socket.on("doubt:thread-created", onThreadCreated);
    socket.on("doubt:thread-updated", onThreadUpdated);
    socket.on("doubt:typing", onTyping);
    return () => {
      socket.off("doubt:thread-created", onThreadCreated);
      socket.off("doubt:thread-updated", onThreadUpdated);
      socket.off("doubt:typing", onTyping);
    };
  }, [socket, activeThreadId, loadThreadsList]);

  const loadThread = React.useCallback((id: string) => {
    setLoadingThread(true);
    DoubtsApi.getThread(id)
      .then((res) => {
        setActiveThread(res.data);
        setTimeout(() => repliesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      })
      .finally(() => setLoadingThread(false));
  }, []);

  const handleSend = async () => {
    if (!composer.trim() || !activeThread) return;
    setSending(true);
    socket?.emit("doubt:typing", { threadId: activeThread.thread._id, userName: user?.name });
    try {
      await DoubtsApi.replyToThread(activeThread.thread._id, {
        content: composer
      });
      setComposer("");
      loadThread(activeThread.thread._id);
    } finally {
      setSending(false);
    }
  };

  const handleCreateThread = async () => {
    if (!newThreadTitle.trim() || !newThreadSubject.trim() || !newThreadBody.trim()) return;
    setCreatingThread(true);
    try {
      const res = await DoubtsApi.createThread({
        title: newThreadTitle,
        subject: newThreadSubject,
        content: newThreadBody
      });
      setThreads((prev) => [res.data, ...prev]);
      setActiveThreadId(res.data._id);
      loadThread(res.data._id);
      setNewThreadTitle("");
      setNewThreadSubject("");
      setNewThreadBody("");
      setShowComposer(false);
    } finally {
      setCreatingThread(false);
    }
  };

  const handleResolve = async (threadId: string) => {
    await DoubtsApi.markResolved(threadId);
    setThreads((prev) =>
      prev.map((t) => (t._id === threadId ? { ...t, status: "resolved" } : t))
    );
    if (activeThread && activeThread.thread._id === threadId) {
      setActiveThread((prev) =>
        prev ? { ...prev, thread: { ...prev.thread, status: "resolved" } } : null
      );
    }
  };

  const handlePin = async (threadId: string) => {
    // There is no explicit pin API on frontend SDK or it acts as a patch status, wait.
    // Let's check how DoubtDiscussionPage2 handles Pin or if it is markResolved / closeThread.
    // Wait, DoubtsApi has markResolved, closeThread, deleteThread, replyToThread, getThread, listThreads, createThread.
    // So there is no pinThread method in DoubtsApi! Let's check DoubtsApi definition:
    // export const DoubtsApi = { listThreads, createThread, getThread, replyToThread, markResolved, closeThread, deleteThread };
    // So indeed there is no pinThread method. Let's remove the Pin button from this page.
  };

  const filteredThreads = threads.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.subject ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesSubject =
      !subjectFilter || (t.subject ?? "").toLowerCase() === subjectFilter.toLowerCase();
    return matchesSearch && matchesSubject;
  });

  const subjectOptions = Array.from(
    new Set(threads.map((t) => t.subject).filter(Boolean))
  ).sort() as string[];

  const messages = activeThread ? flattenReplies(activeThread.replies) : [];

  return (
    <div className="grid h-[calc(100vh-96px)] gap-3 lg:grid-cols-[320px_1fr]">
      {/* ── Left: Thread list ── */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="card-surface flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-ledger-line px-4 py-3">
          <div>
            <p className="font-display text-[11px] font-medium text-foreground">
              Doubt threads
            </p>
            <p className="font-data text-[9px] text-muted">
              {threads.length} thread{threads.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button
            size="sm"
            className="h-7 px-2.5 text-[10px]"
            onClick={() => setShowComposer((v) => !v)}
          >
            <MessageCircle className="mr-1 h-3 w-3" />
            New
          </Button>
        </div>

        {/* New thread form */}
        {showComposer && (
          <div className="border-b border-ledger-line px-4 py-3 space-y-2">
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
                disabled={
                  creatingThread ||
                  !newThreadTitle.trim() ||
                  !newThreadSubject.trim() ||
                  !newThreadBody.trim()
                }
              >
                {creatingThread ? (
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                ) : (
                  <SendHorizonal className="mr-1 h-3 w-3" />
                )}
                {creatingThread ? "Posting…" : "Post"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[10px]"
                onClick={() => setShowComposer(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Search + filter */}
        <div className="flex gap-2 border-b border-ledger-line px-3 py-2">
          <div className="flex flex-1 items-center gap-2 border border-ledger-line px-2.5 py-1.5">
            <Search className="h-3 w-3 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[10px] text-foreground outline-none placeholder:text-muted"
            />
          </div>
          <div className="flex items-center gap-1 border border-ledger-line px-2 py-1.5">
            <Filter className="h-3 w-3 text-muted" />
            <select
              value={subjectFilter ?? ""}
              onChange={(e) => setSubjectFilter(e.target.value || undefined)}
              className="bg-transparent text-[10px] text-foreground outline-none"
            >
              <option value="">All</option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Thread list */}
        <div className="flex-1 overflow-y-auto scroll-thin">
          {loadingThreads ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="ledger-row">
                <div className="w-5 border-r border-ledger-line" />
                <div className="flex-1 px-4 py-3">
                  <div className="h-2.5 w-40 bg-ledger-line/40 animate-pulse rounded-full" />
                  <div className="mt-1.5 h-2 w-24 bg-ledger-line/30 animate-pulse rounded-full" />
                </div>
              </div>
            ))
          ) : filteredThreads.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-muted">
              No open threads in this section.
              <br />
              <button
                onClick={() => setShowComposer(true)}
                className="mt-2 text-[10px] text-muted underline underline-offset-2 hover:text-foreground"
              >
                Start one
              </button>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const isActive = t._id === activeThreadId;
              return (
                <button
                  key={t._id}
                  onClick={() => {
                    setActiveThreadId(t._id);
                    loadThread(t._id);
                  }}
                  className={cn(
                    "ledger-row w-full text-left transition-colors",
                    isActive && "bg-paper/50 dark:bg-ink/50"
                  )}
                >
                  <MarginRail
                    riskLevel={
                      t.isPinned
                        ? "MEDIUM"
                        : t.status === "resolved"
                          ? "LOW"
                          : "HIGH"
                    }
                    status={t.status === "resolved" ? "resolved" : "open"}
                  />
                  <div className="flex flex-1 items-center gap-2 px-3 py-2.5 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {t.isPinned && (
                          <span className="font-data text-[8px] uppercase tracking-wider text-brass">
                            Pinned
                          </span>
                        )}
                        {t.status === "resolved" && (
                          <span className="font-data text-[8px] uppercase tracking-wider text-moss">
                            Resolved
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-foreground truncate">
                        {t.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 font-data text-[9px] text-muted">
                        <span>{t.subject ?? "General"}</span>
                        <span>·</span>
                        <span>{new Date(t.lastActivityAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className="font-data text-[9px] text-muted shrink-0">
                      {t.replyCount}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </motion.section>

      {/* ── Right: Thread detail ── */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.05 }}
        className="card-surface flex flex-col overflow-hidden"
      >
        {activeThread ? (
          <>
            {/* Thread header */}
            <div className="flex items-stretch border-b border-ledger-line">
              <MarginRail
                riskLevel={
                  activeThread.thread.isPinned
                    ? "MEDIUM"
                    : activeThread.thread.status === "resolved"
                      ? "LOW"
                      : "HIGH"
                }
                status={activeThread.thread.status === "resolved" ? "resolved" : "open"}
              />
              <div className="flex flex-1 items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">
                    {activeThread.thread.title}
                  </p>
                  <p className="font-data text-[9px] text-muted">
                    {activeThread.thread.subject ?? "General"} · {activeThread.thread.createdBy?.name ?? "Student"} ·{" "}
                    {new Date(activeThread.thread.createdAt).toLocaleString()}
                  </p>
                </div>
                {user?.role === "teacher" && (
                  <div className="flex gap-1 shrink-0">
                    {activeThread.thread.status !== "resolved" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-[10px]"
                        onClick={() => handleResolve(activeThread.thread._id)}
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Resolve
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Messages as ledger rows */}
            <div className="flex-1 overflow-y-auto scroll-thin">
              {loadingThread && (
                <div className="flex items-center gap-2 border-b border-ledger-line px-4 py-2 text-[10px] text-muted">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Syncing replies…
                </div>
              )}

              {/* Render original question body first */}
              <div className="ledger-row border-b border-ledger-line bg-paper/20">
                <MarginRail riskLevel="HIGH" />
                <div className="flex-1 px-4 py-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-[10px] font-medium text-foreground">
                      {activeThread.thread.createdBy?.name ?? "Author"}
                    </span>
                    <span className="font-data text-[8px] uppercase tracking-wider text-muted">
                      Original Poster
                    </span>
                    <span className="font-data ml-auto text-[9px] text-muted">
                      {new Date(activeThread.thread.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </span>
                  </div>
                  <div
                    className="text-[11px] leading-relaxed text-foreground"
                    dangerouslySetInnerHTML={{
                      __html: formatContentToHtml(activeThread.thread.content || "")
                    }}
                  />
                </div>
              </div>

              {messages.length === 0 && !loadingThread ? (
                <div className="px-4 py-10 text-center text-xs text-muted">
                  No replies yet. Write the first one.
                </div>
              ) : (
                messages.map((m) => {
                  const isTeacher = m.role === "teacher";
                  const highlight = m.isBestAnswer;
                  return (
                    <div key={m._id} className="ledger-row">
                      <MarginRail
                        riskLevel={isTeacher ? "LOW" : undefined}
                        status={m.isBestAnswer ? "resolved" : "open"}
                      />
                      <div
                        className={cn(
                          "flex-1 px-4 py-3",
                          highlight && "border-l-2 border-moss"
                        )}
                      >
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="text-[10px] font-medium text-foreground">
                            {m.authorName}
                          </span>
                          {isTeacher && (
                            <span className="font-data text-[8px] uppercase tracking-wider text-muted">
                              Faculty
                            </span>
                          )}
                          {m.isBestAnswer && (
                            <span className="font-data text-[8px] uppercase tracking-wider text-moss">
                              Best answer
                            </span>
                          )}
                          <span className="font-data ml-auto text-[9px] text-muted">
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </span>
                        </div>
                        <div
                          className="text-[11px] leading-relaxed text-foreground"
                          dangerouslySetInnerHTML={{
                            __html: formatContentToHtml(m.content)
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}

              {typingUsers.length > 0 && (
                <div className="px-4 py-2 font-data text-[9px] text-muted">
                  {typingUsers.join(", ")} typing…
                </div>
              )}
              <div ref={repliesEndRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-ledger-line px-4 py-3">
              <p className="mb-1.5 font-data text-[9px] text-muted">
                Supports <code>**bold**</code> and <code>`code`</code>
              </p>
              <div className="flex items-end gap-2">
                <textarea
                  value={composer}
                  onChange={(e) => {
                    setComposer(e.target.value);
                    socket?.emit("doubt:typing", {
                      threadId: activeThread.thread._id,
                      userName: user?.name
                    });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder="Write a reply."
                  rows={2}
                  className="flex-1 border border-ledger-line bg-surface px-3 py-2 text-[11px] text-foreground outline-none focus:border-ink placeholder:text-muted resize-none"
                />
                <Button
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={handleSend}
                  disabled={!composer.trim() || sending}
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <SendHorizonal className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted">
            Select a thread from the left.
          </div>
        )}
      </motion.section>
    </div>
  );
};
