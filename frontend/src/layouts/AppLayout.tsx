import React from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  MessageCircle,
  Users,
  GraduationCap,
  BookOpen,
  Share2,
  FileText,
  Pencil,
  Check,
  X
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { Button } from "../components/ui/button";
import { cn } from "../utils/cn";
import { ROUTES } from "../routes/paths";

interface AppLayoutProps {
  role: "student" | "teacher";
}

const navItemsByRole: Record<
  AppLayoutProps["role"],
  { label: string; to: string; icon: React.ComponentType<any> }[]
> = {
  teacher: [
    { label: "Overview", to: ROUTES.teacherDashboard, icon: BarChart3 },
    { label: "Tests", to: ROUTES.teacherTests, icon: Check },
    { label: "Assignments", to: ROUTES.teacherAssignments, icon: FileText },
    { label: "Doubts", to: ROUTES.teacherDoubts, icon: MessageCircle },
    { label: "Study Materials", to: ROUTES.teacherMaterials, icon: BookOpen },
    { label: "Peer Sessions", to: ROUTES.teacherPeerSessions, icon: Share2 }
  ],
  student: [
    {
      label: "My Intelligence",
      to: ROUTES.studentDashboard,
      icon: GraduationCap
    },
    { label: "Tests", to: ROUTES.studentTests, icon: Check },
    { label: "Assignments", to: ROUTES.studentAssignments, icon: FileText },
    { label: "Doubts", to: ROUTES.studentDoubts, icon: MessageCircle },
    { label: "Study Materials", to: ROUTES.studentMaterials, icon: BookOpen },
    { label: "Peer Sessions", to: ROUTES.studentPeerSessions, icon: Share2 }
  ]
};

const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, markAllRead, markNotificationRead } =
    useSocket();
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-grade-crimson px-0.5 font-data text-[9px] font-medium text-paper"
          >
            {unreadCount}
          </motion.span>
        )}
      </Button>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute right-0 mt-2 w-80 card-surface z-40 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-ledger-line px-3 py-2">
            <span className="text-[10px] uppercase tracking-wider text-muted">
              Notifications
            </span>
            {notifications.length > 0 && (
              <button
                className="text-[10px] text-muted hover:text-foreground underline-offset-2 hover:underline"
                onClick={markAllRead}
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto scroll-thin">
            {notifications.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted">
                All caught up. Notifications appear as activity happens.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={cn(
                    "w-full border-b border-ledger-line px-3 py-2.5 text-left text-xs transition-colors last:border-b-0",
                    n.isRead
                      ? "text-muted"
                      : "bg-paper/60 dark:bg-ink/60 text-foreground"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-data text-[10px] uppercase tracking-wider text-muted">
                      {n.type.replace(/_/g, " ")}
                    </span>
                    <span className="font-data text-[9px] text-muted">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-foreground">
                    {n.message}
                  </p>
                </button>
              ))
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export const AppLayout: React.FC<AppLayoutProps> = ({ role }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navItems = navItemsByRole[role];
  const { user, logout, updateSection } = useAuth();
  const [editingSection, setEditingSection] = React.useState(false);
  const [sectionInput, setSectionInput] = React.useState(user?.section ?? "");
  const [savingSection, setSavingSection] = React.useState(false);
  const showDashboardHero =
    pathname === ROUTES.teacherDashboard ||
    pathname === ROUTES.studentDashboard;

  const handleSaveSection = async () => {
    if (!sectionInput.trim()) return;
    setSavingSection(true);
    try {
      await updateSection(sectionInput.trim());
      setEditingSection(false);
    } catch {
      // silently fail
    } finally {
      setSavingSection(false);
    }
  };

  return (
    <div className="page-shell flex h-screen overflow-hidden">
      {/* Sidebar — flat ledger panel */}
      <aside className="relative flex h-screen w-60 shrink-0 flex-col overflow-y-auto scroll-thin border-r border-ledger-line bg-surface px-4 py-6">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-2 pb-4 border-b border-ledger-line">
          <div className="flex h-7 w-7 items-center justify-center border border-ledger-line bg-ink text-paper">
            <span className="font-display text-[10px] font-medium">C</span>
          </div>
          <div>
            <p className="font-display text-sm font-medium text-foreground">
              Cognita
            </p>
            <p className="font-data text-[9px] text-muted">
              {user?.section ?? "—"}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-4 flex-1 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            return (
              <NavLink key={item.to} to={item.to}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-2 py-2 text-sm transition-colors",
                    active
                      ? "border-l-2 border-ink bg-paper/60 pl-[6px] text-foreground dark:bg-ink/40"
                      : "border-l-2 border-transparent pl-[6px] text-muted hover:text-foreground hover:bg-paper/40 dark:hover:bg-ink/30"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-xs">{item.label}</span>
                </div>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom: user card + theme */}
        <div className="mt-auto space-y-2 border-t border-ledger-line pt-3">
          {user && (
            <div className="border border-ledger-line px-3 py-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center border border-ledger-line bg-surface font-data text-[10px] font-medium text-foreground">
                    {user.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-foreground leading-tight truncate">
                      {user.name}
                    </p>
                    {editingSection ? (
                      <div className="mt-1 flex items-center gap-1">
                        <input
                          value={sectionInput}
                          onChange={(e) => setSectionInput(e.target.value)}
                          placeholder="Section"
                          className="w-16 border border-ledger-line bg-surface px-1 py-0.5 font-data text-[10px] text-foreground outline-none focus:border-ink"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSaveSection();
                            if (e.key === "Escape") setEditingSection(false);
                          }}
                        />
                        <button
                          onClick={() => void handleSaveSection()}
                          disabled={savingSection}
                          className="text-muted hover:text-moss"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setEditingSection(false)}
                          className="text-muted hover:text-grade-crimson"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="font-data text-[9px] text-muted capitalize flex items-center gap-1">
                        {user.role} · {user.section ?? "No section"}
                        {user.role === "teacher" && (
                          <button
                            onClick={() => {
                              setSectionInput(user.section ?? "");
                              setEditingSection(true);
                            }}
                            className="text-muted hover:text-foreground transition"
                            title="Change section"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-[10px] px-2 shrink-0"
                  onClick={logout}
                >
                  Out
                </Button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto scroll-thin px-6 py-5">
        {showDashboardHero && (
          <div className="mb-4 flex items-center justify-between gap-4 border-b border-ledger-line pb-3">
            <div>
              <p className="font-data text-[10px] uppercase tracking-wider text-muted">
                {role === "teacher" ? "Section" : "Learning"} ·{" "}
                {user?.section ?? "—"}
              </p>
              <h1 className="font-display mt-1 text-lg font-medium text-foreground">
                {role === "teacher"
                  ? "Section health & interventions"
                  : "Your learning graph"}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell />
              <Button
                variant="outline"
                size="sm"
                className="hidden md:inline-flex text-[11px]"
                onClick={() =>
                  navigate(
                    role === "teacher"
                      ? ROUTES.teacherPeerSessions
                      : ROUTES.studentPeerSessions
                  )
                }
              >
                <Users className="mr-2 h-3.5 w-3.5" />
                {role === "teacher" ? "Mentorship graph" : "My mentors"}
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
