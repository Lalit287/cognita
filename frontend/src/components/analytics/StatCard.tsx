import React from "react";
import { cn } from "../../utils/cn";
import { InlineSparkline } from "./InlineSparkline";

interface StatCardProps {
  label: string;
  value: number | string;
  trend?: string;
  sparklineData?: number[];
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  trend,
  sparklineData,
  className
}) => {
  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className="font-data text-sm font-medium text-foreground">
          {value}
        </span>
        {sparklineData && sparklineData.length > 1 && (
          <InlineSparkline data={sparklineData} />
        )}
      </div>
      {trend && (
        <p className="text-[10px] text-muted">{trend}</p>
      )}
    </div>
  );
};
