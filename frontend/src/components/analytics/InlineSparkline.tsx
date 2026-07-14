import React from "react";
import { cn } from "../../utils/cn";

interface InlineSparklineProps {
  data: number[];
  width?: number;
  height?: number;
  className?: string;
  stroke?: string;
}

export const InlineSparkline: React.FC<InlineSparklineProps> = ({
  data,
  width = 40,
  height = 20,
  className,
  stroke = "var(--color-ink)"
}) => {
  if (!data.length) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const padding = 2;

  const points = data
    .map((value, i) => {
      const x = padding + (i / Math.max(data.length - 1, 1)) * (width - padding * 2);
      const y =
        height - padding - ((value - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
