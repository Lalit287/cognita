import React from "react";
import { motion } from "framer-motion";
import {
  AnalyticsApi,
  type PeerSessionDto,
  type StudentStrengthRow,
  type StudentTrendResponse
} from "../../api/analytics";
import {
  StudyMaterialsApi,
  type StudyMaterial
} from "../../api/studyMaterials";
import { InlineSparkline } from "../../components/analytics/InlineSparkline";
import { StatCard } from "../../components/analytics/StatCard";
import {
  MarginRail,
  mapRiskLevel,
  mapTrendStatus,
  type TrendDirection
} from "../../components/ui/MarginRail";
import { Button } from "../../components/ui/button";
import { cn } from "../../utils/cn";
import { Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../routes/paths";

const trendLabel: Record<TrendDirection, string> = {
  up: "improving",
  down: "declining",
  flat: "stable"
};

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [strength, setStrength] = React.useState<StudentStrengthRow[] | null>(null);
  const [trend, setTrend] = React.useState<StudentTrendResponse | null>(null);
  const [peerSessions, setPeerSessions] = React.useState<PeerSessionDto[]>([]);
  const [materials, setMaterials] = React.useState<StudyMaterial[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      AnalyticsApi.getStudentStrength(),
      AnalyticsApi.getStudentTrend(),
      AnalyticsApi.getPeerSessions(),
      StudyMaterialsApi.list({ page: 1, limit: 5 })
    ])
      .then(([strengthRes, trendRes, sessionsRes, materialsRes]) => {
        if (!active) return;
        setStrength(strengthRes.data);
        setTrend(trendRes.data);
        setPeerSessions(Array.isArray(sessionsRes.data) ? sessionsRes.data : []);
        setMaterials(materialsRes.data.materials ?? []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? "Failed to load analytics. Retry from the dashboard.";
        setError(message);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  const overallRiskIndex = React.useMemo(() => {
    if (!strength || strength.length === 0) return 0;
    const avg =
      strength.reduce(
        (acc, row) =>
          acc +
          (row.riskLevel === "HIGH" ? 80 : row.riskLevel === "MEDIUM" ? 50 : 20),
        0
      ) / strength.length;
    return Math.round(avg);
  }, [strength]);

  const engagementAggregates = React.useMemo(() => {
    if (!strength || strength.length === 0) {
      return { repliesGiven: 0, threadsStarted: 0, lateSubmissions: 0, score: 0 };
    }
    const repliesGiven = strength.reduce((acc, row) => acc + (row.repliesGiven || 0), 0);
    const threadsStarted = strength.reduce((acc, row) => acc + (row.doubtsAsked || 0), 0);
    const lateSubmissions = strength.reduce(
      (acc, row) => acc + (row.lateSubmissions || 0),
      0
    );
    const rawScore = repliesGiven * 4 + threadsStarted * 3 - lateSubmissions * 5;
    const score = Math.max(0, Math.min(100, rawScore));
    return { repliesGiven, threadsStarted, lateSubmissions, score };
  }, [strength]);

  const trendSparkline = React.useMemo(
    () => trend?.trendData.map((r) => r.strengthScore) ?? [],
    [trend]
  );

  const avgStrength = React.useMemo(() => {
    if (!strength || strength.length === 0) return 0;
    return (
      strength.reduce((a, s) => a + s.strengthScore, 0) / strength.length
    );
  }, [strength]);

  return (
    <div className="space-y-4">
      {/* Top strip */}
      <section className="card-surface px-4 py-3">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <StatCard
            label="Subjects tracked"
            value={strength?.length ?? (loading ? "—" : 0)}
          />
          <StatCard
            label="Risk index"
            value={loading ? "—" : overallRiskIndex}
            trend="Lower is better"
          />
          <StatCard
            label="Avg strength"
            value={loading ? "—" : avgStrength.toFixed(1)}
            sparklineData={trendSparkline.length > 1 ? trendSparkline : undefined}
          />
          <StatCard
            label="Engagement"
            value={loading ? "—" : engagementAggregates.score}
            trend={`${engagementAggregates.repliesGiven} replies · ${engagementAggregates.threadsStarted} threads`}
          />
        </div>
      </section>

      {/* Learning graph — subject strength rows */}
      <section className="card-surface">
        <div className="border-b border-ledger-line px-4 py-2">
          <h2 className="font-display text-sm font-medium text-foreground">
            Learning graph
          </h2>
          <p className="text-[10px] text-muted">
            Subject strength scores. Last 30 days.
          </p>
        </div>

        {loading || strength === null ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ledger-row">
              <div className="w-5 border-r border-ledger-line" />
              <div className="flex-1 px-4 py-3">
                <div className="h-3 w-32 bg-ledger-line/40 animate-pulse" />
              </div>
            </div>
          ))
        ) : strength.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-muted">
            No subject data yet. Submit assignments and participate in doubt threads to populate this ledger.
          </div>
        ) : (
          strength.map((s) => (
            <div key={s.subject} className="ledger-row">
              <MarginRail
                riskLevel={mapRiskLevel(s.riskLevel)}
                trend={
                  s.strengthScore >= 70
                    ? "up"
                    : s.strengthScore >= 40
                      ? "flat"
                      : "down"
                }
              />
              <div className="flex flex-1 items-center gap-4 px-3 py-2.5 text-[11px] min-w-0">
                <span className="flex-1 font-medium text-foreground truncate">
                  {s.subject}
                </span>
                <span className="font-data text-foreground shrink-0">
                  {s.strengthScore.toFixed(0)}
                </span>
                <span className="font-data text-[10px] text-muted uppercase hidden sm:inline">
                  Risk: {s.riskLevel}
                </span>
                <InlineSparkline
                  data={[s.avgMarks, s.strengthScore, 100 - (s.lateSubmissions * 10)]}
                  width={40}
                  height={18}
                />
                <span className="font-data text-[10px] text-muted hidden md:inline">
                  {s.totalSubmissions} sub · {s.doubtsAsked} doubts
                </span>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Performance trend — inline row */}
      <section className="card-surface">
        <div className="border-b border-ledger-line px-4 py-2">
          <h2 className="font-display text-sm font-medium text-foreground">
            Performance trend
          </h2>
        </div>
        <div className="ledger-row">
          <MarginRail
            trend={trend ? mapTrendStatus(trend.trendStatus) : "flat"}
            riskLevel={
              trend?.trendStatus === "DECLINING"
                ? "MEDIUM"
                : trend?.trendStatus === "IMPROVING"
                  ? "LOW"
                  : undefined
            }
          />
          <div className="flex flex-1 items-center gap-4 px-3 py-3 text-[11px]">
            {trend && trend.trendData.length > 0 ? (
              <>
                <InlineSparkline
                  data={trendSparkline}
                  width={120}
                  height={32}
                  className="shrink-0"
                />
                <div>
                  <p className="font-data text-foreground capitalize">
                    {trendLabel[mapTrendStatus(trend.trendStatus)]}
                  </p>
                  {trend.percentageChange !== null && (
                    <p className="font-data text-[10px] text-muted">
                      {trend.percentageChange >= 0 ? "+" : ""}
                      {trend.percentageChange.toFixed(1)}% vs last period
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-muted">
                Insufficient data. Trend appears after several weeks of graded work.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Engagement breakdown — ledger rows */}
      <section className="card-surface">
        <div className="border-b border-ledger-line px-4 py-2">
          <h2 className="font-display text-sm font-medium text-foreground">
            Engagement breakdown
          </h2>
          <p className="text-[10px] text-muted">
            Replies, threads, and late submissions.
          </p>
        </div>
        {[
          { label: "Replies given", value: engagementAggregates.repliesGiven },
          { label: "Threads started", value: engagementAggregates.threadsStarted },
          { label: "Late submissions", value: engagementAggregates.lateSubmissions }
        ].map((item) => (
          <div key={item.label} className="ledger-row">
            <MarginRail
              riskLevel={item.label === "Late submissions" && item.value > 0 ? "MEDIUM" : "LOW"}
              trend="flat"
            />
            <div className="flex flex-1 items-center justify-between px-3 py-2 text-[11px]">
              <span className="text-foreground">{item.label}</span>
              <span className="font-data text-foreground">{item.value}</span>
            </div>
          </div>
        ))}
        <div className="border-t border-ledger-line px-4 py-2 font-data text-[10px] text-muted">
          Engagement score: {engagementAggregates.score}/100
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Peer sessions */}
        <section className="card-surface">
          <div className="flex items-center justify-between border-b border-ledger-line px-4 py-2">
            <div>
              <h2 className="font-display text-sm font-medium text-foreground">
                Peer sessions
              </h2>
              <p className="text-[10px] text-muted">Scheduled and completed.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-[10px]"
              onClick={() => navigate(ROUTES.studentPeerSessions)}
            >
              View all
            </Button>
          </div>
          {peerSessions.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              No sessions scheduled. Matches appear when your teacher confirms pairings.
            </div>
          ) : (
            peerSessions.map((s) => (
              <div key={s._id} className="ledger-row">
                <MarginRail
                  riskLevel="LOW"
                  trend="flat"
                  status={s.status === "COMPLETED" ? "resolved" : "open"}
                />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <Clock className="h-3.5 w-3.5 text-muted shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground truncate">
                      {s.strongStudent?.name ?? "Mentor"} →{" "}
                      {s.weakStudent?.name ?? "Student"}
                    </p>
                    <p className="text-[10px] text-muted">{s.subject}</p>
                  </div>
                  <span className="font-data text-[10px] text-muted uppercase">
                    {s.status.toLowerCase()}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Study materials */}
        <section className="card-surface">
          <div className="border-b border-ledger-line px-4 py-2">
            <h2 className="font-display text-sm font-medium text-foreground">
              Study materials
            </h2>
            <p className="text-[10px] text-muted">Recent uploads.</p>
          </div>
          {materials.length === 0 ? (
            <div className="px-4 py-6 text-xs text-muted">
              No materials uploaded for your section.
            </div>
          ) : (
            materials.map((m) => (
              <div key={m._id} className="ledger-row">
                <MarginRail riskLevel="LOW" trend="flat" />
                <div className="flex flex-1 items-center gap-3 px-3 py-2 text-[11px]">
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground truncate">{m.title}</p>
                    <p className="text-[10px] text-muted">
                      {m.subject} · {m.section}
                    </p>
                  </div>
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] text-foreground underline underline-offset-2"
                  >
                    Open
                  </a>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="card-surface border-grade-crimson px-4 py-3 text-[11px] text-grade-crimson"
        >
          {error}
        </motion.div>
      )}
    </div>
  );
};
