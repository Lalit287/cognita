import React from "react";
import { motion } from "framer-motion";
import {
  AnalyticsApi,
  type PeerSession,
  type PeerSuggestion,
  type RiskStudent,
  type TopPerformerRow,
  type SectionAnalyticsRow,
  mapRiskStudents,
  mapPeerSuggestions,
  mapPeerSessions
} from "../../api/analytics";
import { DashboardApi, type TeacherDashboardData } from "../../api/dashboard";
import { StatCard } from "../../components/analytics/StatCard";
import { InlineSparkline } from "../../components/analytics/InlineSparkline";
import {
  MarginRail,
  mapRiskBand,
  mapTrendStatus,
  type RiskLevel,
  type TrendDirection
} from "../../components/ui/MarginRail";
import { ProgressBar } from "../../components/analytics/ProgressBar";
import { Button } from "../../components/ui/button";
import { cn } from "../../utils/cn";
import {
  ChevronRight,
  Clock,
  Link2,
  Users,
  X,
  Search,
  ArrowUpDown,
  AlertTriangle,
  BookOpen,
  MessageCircle,
  Target,
  Sparkles
} from "lucide-react";

type AttentionRow = {
  id: string;
  label: string;
  detail: string;
  meta?: string;
  riskLevel?: RiskLevel;
  trend?: TrendDirection;
  status?: "resolved" | "open";
  sparkline?: number[];
  onAction?: () => void;
  actionLabel?: string;
};

const trendLabel: Record<TrendDirection, string> = {
  up: "improving",
  down: "declining",
  flat: "stable"
};

export const TeacherDashboardPage: React.FC = () => {
  const [riskStudents, setRiskStudents] = React.useState<RiskStudent[]>([]);
  const [peerSuggestions, setPeerSuggestions] = React.useState<PeerSuggestion[]>([]);
  const [peerSessions, setPeerSessions] = React.useState<PeerSession[]>([]);
  const [topPerformers, setTopPerformers] = React.useState<TopPerformerRow[]>([]);
  const [sectionAnalytics, setSectionAnalytics] = React.useState<SectionAnalyticsRow[]>([]);
  const [dashboardData, setDashboardData] = React.useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [riskFilter, setRiskFilter] = React.useState<"all" | "high" | "medium">("all");
  const [showStudentDirectory, setShowStudentDirectory] = React.useState(false);
  const [studentSearch, setStudentSearch] = React.useState("");
  const [studentSort, setStudentSort] = React.useState<"name" | "risk" | "marks" | "engagement">("name");
  const [studentSortAsc, setStudentSortAsc] = React.useState(true);
  const [directoryFilter, setDirectoryFilter] = React.useState<"all" | "high" | "medium" | "low">("all");
  const [planStudent, setPlanStudent] = React.useState<RiskStudent | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    setLoading(true);
    Promise.all([
      AnalyticsApi.getRiskStudents(),
      AnalyticsApi.getSectionAnalytics(),
      AnalyticsApi.getPeerSuggestions("Mathematics"),
      AnalyticsApi.getPeerSessions(),
      AnalyticsApi.getInterventions(),
      AnalyticsApi.getTopPerformers(),
      DashboardApi.getTeacherDashboard().catch(() => ({ data: null }))
    ])
      .then(
        ([
          riskRes,
          sectionRes,
          suggestionRes,
          sessionsRes,
          _interventionsRes,
          topRes,
          dashRes
        ]) => {
          if (!isMounted) return;
          setRiskStudents(mapRiskStudents(riskRes.data));
          setPeerSuggestions(mapPeerSuggestions(suggestionRes.data));
          setPeerSessions(mapPeerSessions(sessionsRes.data));
          setTopPerformers(topRes.data);
          setSectionAnalytics(sectionRes.data);
          if (dashRes.data) setDashboardData(dashRes.data);
        }
      )
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, []);

  const highRisk = riskStudents.filter((s) => s.riskBand === "high");
  const mediumRisk = riskStudents.filter((s) => s.riskBand === "medium");

  const filteredStudents =
    riskFilter === "all"
      ? riskStudents
      : riskStudents.filter((s) => s.riskBand === riskFilter);

  const weakTopicsData = React.useMemo(() => {
    if (sectionAnalytics.length === 0) return [];
    return sectionAnalytics
      .slice()
      .sort((a, b) => b.weakTopicScore - a.weakTopicScore)
      .slice(0, 6);
  }, [sectionAnalytics]);

  const attentionRows = React.useMemo((): AttentionRow[] => {
    const rows: AttentionRow[] = [];

    filteredStudents
      .filter((s) => s.riskBand !== "low" || s.needsIntervention)
      .slice(0, 6)
      .forEach((s) => {
        rows.push({
          id: `student-${s.studentId}`,
          label: s.name,
          detail: `Risk: ${mapRiskBand(s.riskBand)}`,
          meta: `risk ${s.riskIndex.toFixed(0)} · ${trendLabel[mapTrendStatus(s.trendStatus)]}`,
          riskLevel: mapRiskBand(s.riskBand),
          trend: mapTrendStatus(s.trendStatus),
          sparkline: [s.avgMarks, s.engagementScore, s.riskIndex],
          onAction: () => setPlanStudent(s),
          actionLabel: "Plan"
        });
      });

    if (dashboardData && dashboardData.pendingGrading > 0) {
      rows.push({
        id: "pending-grading",
        label: "Pending grading",
        detail: `${dashboardData.pendingGrading} submissions ungraded`,
        meta: `${dashboardData.gradedSubmissions} graded · ${dashboardData.totalSubmissions} total`,
        riskLevel: dashboardData.pendingGrading > 20 ? "MEDIUM" : "LOW",
        trend: "flat"
      });
    }

    const topWeak = weakTopicsData[0];
    if (topWeak) {
      rows.push({
        id: `weak-${topWeak.subject}`,
        label: topWeak.subject,
        detail: `Weakness score ${Math.round(topWeak.weakTopicScore)}`,
        meta: `${topWeak.doubtCount} doubt threads · avg ${topWeak.avgMarks.toFixed(1)}`,
        riskLevel:
          topWeak.weakTopicScore >= 75
            ? "HIGH"
            : topWeak.weakTopicScore >= 55
              ? "MEDIUM"
              : "LOW",
        trend: "down",
        sparkline: weakTopicsData.map((t) => t.weakTopicScore)
      });
    }

    peerSessions
      .filter((s) => s.status === "SCHEDULED")
      .slice(0, 2)
      .forEach((s) => {
        rows.push({
          id: `session-${s.id}`,
          label: `${s.mentorName} → ${s.menteeName}`,
          detail: s.subject,
          meta: new Date(s.scheduledFor).toLocaleString(),
          riskLevel: "LOW",
          trend: "up",
          status: "open"
        });
      });

    return rows;
  }, [filteredStudents, dashboardData, weakTopicsData, peerSessions]);

  const sortedDirectoryStudents = React.useMemo(() => {
    let list = [...riskStudents];
    if (directoryFilter !== "all") {
      list = list.filter((s) => s.riskBand === directoryFilter);
    }
    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      let cmp = 0;
      switch (studentSort) {
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "risk":
          cmp = a.riskIndex - b.riskIndex;
          break;
        case "marks":
          cmp = a.avgMarks - b.avgMarks;
          break;
        case "engagement":
          cmp = a.engagementScore - b.engagementScore;
          break;
      }
      return studentSortAsc ? cmp : -cmp;
    });
    return list;
  }, [riskStudents, directoryFilter, studentSearch, studentSort, studentSortAsc]);

  const toggleSort = (col: typeof studentSort) => {
    if (studentSort === col) {
      setStudentSortAsc(!studentSortAsc);
    } else {
      setStudentSort(col);
      setStudentSortAsc(true);
    }
  };

  const riskSparkline = riskStudents.slice(0, 8).map((s) => s.riskIndex);

  return (
    <div className="space-y-4">
      {/* Intervention plan modal */}
      {planStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mx-4 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden card-surface"
          >
            <div className="flex items-stretch border-b border-ledger-line">
              <MarginRail
                riskLevel={mapRiskBand(planStudent.riskBand)}
                trend={mapTrendStatus(planStudent.trendStatus)}
              />
              <div className="flex flex-1 items-center justify-between px-4 py-3">
                <div>
                  <h2 className="font-display text-sm font-medium text-foreground">
                    Intervention plan — {planStudent.name}
                  </h2>
                  <p className="font-data text-[10px] text-muted">
                    ID: {planStudent.studentId.slice(0, 12)}
                  </p>
                </div>
                <button
                  onClick={() => setPlanStudent(null)}
                  className="flex h-8 w-8 items-center justify-center text-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scroll-thin px-4 py-4 space-y-3 text-[11px]">
              <div className="grid grid-cols-3 gap-2 border border-ledger-line">
                <div className="px-3 py-2 text-center border-r border-ledger-line">
                  <p className="font-data text-base text-foreground">
                    {planStudent.riskIndex.toFixed(0)}
                  </p>
                  <p className="text-[10px] text-muted">Risk index</p>
                </div>
                <div className="px-3 py-2 text-center border-r border-ledger-line">
                  <p className="font-data text-base text-foreground">
                    {planStudent.avgMarks.toFixed(1)}
                  </p>
                  <p className="text-[10px] text-muted">Avg marks</p>
                </div>
                <div className="px-3 py-2 text-center">
                  <p className="font-data text-base text-foreground">
                    {planStudent.engagementScore.toFixed(0)}%
                  </p>
                  <p className="text-[10px] text-muted">Engagement</p>
                </div>
              </div>

              <div className="border border-ledger-line px-3 py-2.5">
                <div className="flex items-center gap-2 mb-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-muted" />
                  <p className="font-medium text-foreground">Risk assessment</p>
                </div>
                <p className="text-muted leading-relaxed">
                  {planStudent.riskBand === "high"
                    ? `${planStudent.name}: risk index ${planStudent.riskIndex.toFixed(0)}. Intervention recommended — one-on-one session, peer mentoring, closer assignment tracking.`
                    : planStudent.riskBand === "medium"
                      ? `${planStudent.name}: risk index ${planStudent.riskIndex.toFixed(0)}. Monitor over the next 2 weeks. Consider peer mentor pairing.`
                      : `${planStudent.name}: risk index ${planStudent.riskIndex.toFixed(0)}. Low risk. Candidate for peer mentoring.`}
                </p>
              </div>

              <div>
                <p className="font-medium text-foreground mb-2">Recommended actions</p>
                <div className="space-y-1.5">
                  {planStudent.riskBand === "high" && (
                    <>
                      <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                        <Target className="h-3.5 w-3.5 text-grade-crimson mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">Academic support</p>
                          <p className="text-[10px] text-muted mt-0.5">
                            Schedule one-on-one session. Identify knowledge gaps.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                        <Users className="h-3.5 w-3.5 text-muted mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">Peer mentoring</p>
                          <p className="text-[10px] text-muted mt-0.5">
                            Pair with top-performing student via Peer Sessions.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                        <MessageCircle className="h-3.5 w-3.5 text-muted mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">Engagement</p>
                          <p className="text-[10px] text-muted mt-0.5">
                            Encourage doubt thread participation.
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  {planStudent.riskBand === "medium" && (
                    <>
                      <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                        <Target className="h-3.5 w-3.5 text-brass mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">Monitor</p>
                          <p className="text-[10px] text-muted mt-0.5">
                            Watch for 2 weeks. Escalate if risk increases.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                        <BookOpen className="h-3.5 w-3.5 text-muted mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-foreground">Study materials</p>
                          <p className="text-[10px] text-muted mt-0.5">
                            Share targeted resources for weak subjects.
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  {planStudent.riskBand === "low" && (
                    <div className="flex items-start gap-2 border border-ledger-line px-3 py-2">
                      <Users className="h-3.5 w-3.5 text-moss mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-foreground">Mentor candidate</p>
                        <p className="text-[10px] text-muted mt-0.5">
                          Pair with at-risk students as peer mentor.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="border border-ledger-line px-3 py-2">
                  <p className="text-[10px] text-muted">Trend</p>
                  <p className="font-data text-[11px] text-foreground capitalize">
                    {trendLabel[mapTrendStatus(planStudent.trendStatus)]}
                  </p>
                </div>
                <div className="border border-ledger-line px-3 py-2">
                  <p className="text-[10px] text-muted">Submissions</p>
                  <p className="font-data text-sm text-foreground">
                    {planStudent.totalSubmissions}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-ledger-line px-4 py-2">
              <Button variant="ghost" size="sm" onClick={() => setPlanStudent(null)}>
                Close
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Student directory modal */}
      {showStudentDirectory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mx-4 flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden card-surface"
          >
            <div className="flex items-center justify-between border-b border-ledger-line px-4 py-3">
              <div>
                <h2 className="font-display text-sm font-medium text-foreground">
                  Student directory
                </h2>
                <p className="font-data text-[10px] text-muted">
                  {riskStudents.length} students
                </p>
              </div>
              <button
                onClick={() => setShowStudentDirectory(false)}
                className="text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-ledger-line px-4 py-2">
              <div className="flex flex-1 items-center gap-2 border border-ledger-line px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-muted" />
                <input
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search by name or ID"
                  className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
                />
              </div>
              <div className="inline-flex gap-1 border border-ledger-line p-0.5 text-[10px]">
                {(["all", "high", "medium", "low"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDirectoryFilter(f)}
                    className={cn(
                      "px-2 py-0.5 capitalize",
                      directoryFilter === f
                        ? "bg-foreground text-paper"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-2 px-4 py-2 text-[10px] uppercase tracking-wider text-muted border-b border-ledger-line">
              {([
                { key: "name" as const, label: "Student" },
                { key: "risk" as const, label: "Risk" },
                { key: "marks" as const, label: "Avg marks" },
                { key: "engagement" as const, label: "Engagement" }
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => toggleSort(key)}
                  className="flex items-center gap-1 text-left hover:text-foreground"
                >
                  {label}
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              ))}
              <span>Status</span>
            </div>

            <div className="flex-1 overflow-y-auto scroll-thin">
              {sortedDirectoryStudents.length === 0 ? (
                <div className="px-4 py-12 text-center text-xs text-muted">
                  No students match this search.
                </div>
              ) : (
                sortedDirectoryStudents.map((s) => (
                  <div key={s.studentId} className="ledger-row text-[11px]">
                    <MarginRail
                      riskLevel={mapRiskBand(s.riskBand)}
                      trend={mapTrendStatus(s.trendStatus)}
                    />
                    <div className="grid flex-1 grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-2 px-3 py-2.5 items-center">
                      <div>
                        <p className="text-xs font-medium text-foreground">{s.name}</p>
                        <p className="font-data text-[10px] text-muted">
                          {s.studentId.slice(0, 10)}
                        </p>
                      </div>
                      <div>
                        <ProgressBar value={s.riskIndex} />
                        <p className="font-data mt-0.5 text-[10px] text-muted">
                          {s.riskIndex.toFixed(0)}
                        </p>
                      </div>
                      <p className="font-data text-foreground">{s.avgMarks.toFixed(1)}</p>
                      <p className="font-data text-foreground">
                        {s.engagementScore.toFixed(0)}%
                      </p>
                      <p className="font-data text-[10px] text-foreground uppercase">
                        {s.riskBand}
                        {s.needsIntervention && " · flagged"}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-ledger-line px-4 py-2 text-[10px] text-muted">
              <span>
                {sortedDirectoryStudents.length} of {riskStudents.length}
              </span>
              <Button variant="ghost" size="sm" onClick={() => setShowStudentDirectory(false)}>
                Close
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Ledger top strip */}
      <section className="card-surface px-4 py-3">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <StatCard
            label="Assignments"
            value={dashboardData?.totalAssignments ?? "—"}
            className="cursor-pointer"
          />
          <StatCard
            label="Submissions"
            value={dashboardData?.totalSubmissions ?? riskStudents.reduce((a, s) => a + s.totalSubmissions, 0)}
            sparklineData={riskSparkline.length > 1 ? riskSparkline : undefined}
          />
          <StatCard
            label="Avg marks"
            value={
              dashboardData
                ? dashboardData.averageMarks.toFixed(1)
                : riskStudents.length
                  ? (riskStudents.reduce((a, s) => a + s.avgMarks, 0) / riskStudents.length).toFixed(1)
                  : "—"
            }
          />
          <StatCard
            label="Students"
            value={dashboardData?.totalStudents ?? riskStudents.length}
            trend={`${highRisk.length} high · ${mediumRisk.length} medium`}
            className="cursor-pointer"
          />
          <button
            onClick={() => setShowStudentDirectory(true)}
            className="ml-auto text-[10px] text-muted hover:text-foreground underline-offset-2 hover:underline"
          >
            Open directory
          </button>
        </div>
      </section>

      {/* Attention ledger */}
      <section className="card-surface">
        <div className="flex items-center justify-between border-b border-ledger-line px-4 py-2">
          <div>
            <h2 className="font-display text-sm font-medium text-foreground">
              Needs attention
            </h2>
            <p className="text-[10px] text-muted">
              Students, grading, and subjects flagged this week.
            </p>
          </div>
          <div className="inline-flex gap-0.5 border border-ledger-line p-0.5 text-[10px]">
            {(["all", "high", "medium"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setRiskFilter(f)}
                className={cn(
                  "px-2 py-0.5 capitalize",
                  riskFilter === f
                    ? "bg-foreground text-paper"
                    : "text-muted hover:text-foreground"
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="ledger-row">
                <div className="w-5 border-r border-ledger-line" />
                <div className="flex-1 px-4 py-3">
                  <div className="h-3 w-40 bg-ledger-line/40 animate-pulse" />
                </div>
              </div>
            ))
          ) : attentionRows.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted">
              No items flagged. Data will appear as submissions and activity accumulate.
            </div>
          ) : (
            attentionRows.map((row) => (
              <div key={row.id} className="ledger-row group">
                <MarginRail
                  riskLevel={row.riskLevel}
                  trend={row.trend}
                  status={row.status}
                />
                <div className="flex flex-1 items-center gap-3 px-3 py-2.5 min-w-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground truncate">
                      {row.label}
                    </p>
                    <p className="text-[10px] text-muted">{row.detail}</p>
                  </div>
                  {row.sparkline && row.sparkline.length > 1 && (
                    <InlineSparkline data={row.sparkline} width={40} height={20} />
                  )}
                  {row.meta && (
                    <p className="font-data hidden sm:block text-[10px] text-muted shrink-0">
                      {row.meta}
                    </p>
                  )}
                  {row.onAction && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 shrink-0 text-[10px] opacity-0 group-hover:opacity-100"
                      onClick={row.onAction}
                    >
                      {row.actionLabel}
                      <ChevronRight className="ml-0.5 h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Risk radar — dense row list */}
      <section className="card-surface">
        <div className="border-b border-ledger-line px-4 py-2">
          <h2 className="font-display text-sm font-medium text-foreground">
            Risk radar
          </h2>
          <p className="text-[10px] text-muted">
            Full section roster with risk index and trend.
          </p>
        </div>
        <div>
          {loading ? (
            <div className="px-4 py-6 text-xs text-muted">Loading roster…</div>
          ) : filteredStudents.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted">
              No students in this filter.
            </div>
          ) : (
            filteredStudents.map((s) => (
              <div key={s.id} className="ledger-row group">
                <MarginRail
                  riskLevel={mapRiskBand(s.riskBand)}
                  trend={mapTrendStatus(s.trendStatus)}
                  status={s.needsIntervention ? "open" : undefined}
                />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 min-w-0 text-[11px]">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">{s.name}</p>
                    <p className="font-data text-[10px] text-muted">
                      {s.studentId.slice(0, 8)}
                    </p>
                  </div>
                  <span className="font-data text-foreground">
                    {s.riskIndex.toFixed(0)}
                  </span>
                  <span className="font-data text-[10px] text-muted uppercase hidden md:inline">
                    {mapRiskBand(s.riskBand)}
                  </span>
                  <span className="font-data text-[10px] text-muted capitalize hidden md:inline">
                    {trendLabel[mapTrendStatus(s.trendStatus)]}
                  </span>
                  <InlineSparkline
                    data={[s.engagementScore, s.avgMarks, s.riskIndex]}
                    width={40}
                    height={18}
                  />
                  <span className="font-data text-[10px] text-muted">
                    {s.engagementScore.toFixed(0)}%
                  </span>
                  {s.needsIntervention && (
                    <span className="text-[10px] text-grade-crimson">flagged</span>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[10px] opacity-0 group-hover:opacity-100"
                    onClick={() => setPlanStudent(s)}
                  >
                    Plan
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Secondary ledger sections */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weak topics */}
        <section className="card-surface">
          <div className="border-b border-ledger-line px-4 py-2">
            <h2 className="font-display text-sm font-medium text-foreground">
              Weak topics
            </h2>
            <p className="text-[10px] text-muted">Section-level subject weakness.</p>
          </div>
          {weakTopicsData.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              Subject analytics populate after assignments are graded.
            </div>
          ) : (
            weakTopicsData.map((t) => (
              <div key={t.subject} className="ledger-row">
                <MarginRail
                  riskLevel={
                    t.weakTopicScore >= 75
                      ? "HIGH"
                      : t.weakTopicScore >= 55
                        ? "MEDIUM"
                        : "LOW"
                  }
                  trend="down"
                />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <span className="flex-1 text-foreground">{t.subject}</span>
                  <InlineSparkline
                    data={[t.avgMarks, t.weakTopicScore, t.doubtCount]}
                    width={40}
                    height={18}
                  />
                  <span className="font-data text-foreground">
                    {Math.round(t.weakTopicScore)}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Peer mentorship */}
        <section className="card-surface">
          <div className="flex items-center justify-between border-b border-ledger-line px-4 py-2">
            <div>
              <h2 className="font-display text-sm font-medium text-foreground">
                Peer mentorship
              </h2>
              <p className="text-[10px] text-muted">Suggested pairings.</p>
            </div>
            <Button variant="outline" size="sm" className="h-7 text-[10px]">
              <Link2 className="mr-1 h-3 w-3" />
              New session
            </Button>
          </div>
          {peerSuggestions.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              No pairings yet. Suggestions appear as performance data accumulates.
            </div>
          ) : (
            peerSuggestions.map((s) => (
              <div key={s.id} className="ledger-row">
                <MarginRail riskLevel="LOW" trend="up" />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground truncate">
                      {s.mentorName} ↔ {s.studentName}
                    </p>
                    <p className="text-[10px] text-muted">{s.subject} · {s.reason}</p>
                  </div>
                  <span className="font-data text-[10px] text-moss">
                    +{(s.predictedLift * 100).toFixed(1)}%
                  </span>
                  <Button variant="ghost" size="sm" className="h-7 text-[10px]">
                    Schedule
                  </Button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Intervention stream */}
        <section className="card-surface">
          <div className="border-b border-ledger-line px-4 py-2">
            <h2 className="font-display text-sm font-medium text-foreground">
              Intervention stream
            </h2>
            <p className="text-[10px] text-muted">Peer session timeline.</p>
          </div>
          {peerSessions.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              No peer sessions recorded.
            </div>
          ) : (
            peerSessions.map((s) => (
              <div key={s.id} className="ledger-row">
                <MarginRail
                  riskLevel="LOW"
                  trend="flat"
                  status={s.status === "COMPLETED" ? "resolved" : "open"}
                />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <Clock className="h-3.5 w-3.5 text-muted shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground">
                      {s.mentorName} → {s.menteeName}
                    </p>
                    <p className="text-[10px] text-muted">{s.subject}</p>
                  </div>
                  <span className="font-data text-[10px] text-muted uppercase">
                    {s.status.toLowerCase()}
                  </span>
                  <span className="font-data text-[10px] text-muted hidden sm:inline">
                    {new Date(s.scheduledFor).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Top performers */}
        <section className="card-surface">
          <div className="border-b border-ledger-line px-4 py-2">
            <h2 className="font-display text-sm font-medium text-foreground">
              Top performers
            </h2>
            <p className="text-[10px] text-muted">Highest strength scores.</p>
          </div>
          {topPerformers.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              Performance data requires graded submissions.
            </div>
          ) : (
            topPerformers.map((p, idx) => (
              <div key={p.studentId} className="ledger-row">
                <MarginRail riskLevel="LOW" trend="up" />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <span className="font-data text-muted w-4">#{idx + 1}</span>
                  <span className="flex-1 text-foreground">
                    {p.studentName || p.studentId}
                  </span>
                  <span className="font-data text-foreground">
                    {p.avgMarks.toFixed(1)}
                  </span>
                  <span className="font-data text-[10px] text-muted">
                    str {p.overallStrength.toFixed(0)}
                  </span>
                  <InlineSparkline
                    data={[p.engagementScore, p.avgMarks, 100 - p.riskIndex]}
                    width={40}
                    height={18}
                  />
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {/* Section snapshot */}
      {dashboardData && (
        <section className="card-surface px-4 py-3">
          <h2 className="font-display text-sm font-medium text-foreground mb-2">
            Section snapshot
          </h2>
          <div className="flex flex-wrap gap-x-6 gap-y-1 font-data text-[11px]">
            <span>
              <span className="text-muted">Graded </span>
              {dashboardData.gradedSubmissions}
            </span>
            <span>
              <span className="text-muted">Pending </span>
              {dashboardData.pendingGrading}
            </span>
            <span>
              <span className="text-muted">Late </span>
              {dashboardData.lateSubmissions}
            </span>
            <span>
              <span className="text-muted">Active sessions </span>
              {peerSessions.filter((s) => s.status === "SCHEDULED").length}
            </span>
          </div>
        </section>
      )}
    </div>
  );
};
