import React from "react";
import { cn } from "../../utils/cn";

export type RiskLevel = "HIGH" | "MEDIUM" | "LOW";
export type TrendDirection = "up" | "down" | "flat";
export type MarginStatus = "resolved" | "open";

export interface MarginRailProps {
  riskLevel?: RiskLevel;
  trend?: TrendDirection;
  status?: MarginStatus;
  className?: string;
}

const riskColor: Record<RiskLevel, string> = {
  HIGH: "var(--color-grade-crimson)",
  MEDIUM: "var(--color-brass)",
  LOW: "var(--color-moss)"
};

const trendArrow: Record<TrendDirection, string> = {
  up: "M4 14 L8 6 L12 14",
  down: "M4 6 L8 14 L12 14",
  flat: "M3 10 L13 10"
};

export function mapRiskBand(band: "low" | "medium" | "high"): RiskLevel {
  return band.toUpperCase() as RiskLevel;
}

export function mapRiskLevel(level: "LOW" | "MEDIUM" | "HIGH"): RiskLevel {
  return level;
}

export function mapTrendStatus(
  status: "IMPROVING" | "DECLINING" | "STABLE" | "INSUFFICIENT_DATA"
): TrendDirection {
  if (status === "IMPROVING") return "up";
  if (status === "DECLINING") return "down";
  return "flat";
}

export const MarginRail: React.FC<MarginRailProps> = ({
  riskLevel,
  trend,
  status = "open",
  className
}) => {
  const tickColor = riskLevel ? riskColor[riskLevel] : "var(--color-ledger-line)";
  const arrowColor =
    trend === "up"
      ? "var(--color-moss)"
      : trend === "down"
        ? "var(--color-grade-crimson)"
        : "var(--color-muted)";

  return (
    <div
      className={cn(
        "relative flex w-5 shrink-0 flex-col items-center border-r border-ledger-line py-2",
        className
      )}
      aria-hidden
    >
      <svg
        width="16"
        height="48"
        viewBox="0 0 16 48"
        fill="none"
        className="overflow-visible"
      >
        {/* Vertical rail line */}
        <line
          x1="8"
          y1="2"
          x2="8"
          y2="46"
          stroke="var(--color-ledger-line)"
          strokeWidth="1"
        />

        {/* Risk tick mark */}
        {riskLevel && (
          <path
            d="M8 8 L8 20"
            stroke={tickColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            className="margin-rail-draw"
          />
        )}

        {/* Trend arrow */}
        {trend && (
          <path
            d={trendArrow[trend]}
            stroke={arrowColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            transform="translate(0, 22)"
            className="margin-rail-draw"
            style={{ animationDelay: "80ms" }}
          />
        )}

        {/* Resolved check */}
        {status === "resolved" && (
          <path
            d="M5 38 L7.5 41 L12 34"
            stroke="var(--color-moss)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            className="margin-rail-draw"
            style={{ animationDelay: "160ms" }}
          />
        )}
      </svg>
    </div>
  );
};
