import { memo, useId } from "react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-9 h-9 rounded-[10px]",
  md: "w-11 h-11 rounded-[12px]",
  lg: "w-14 h-14 rounded-[16px]",
  xl: "w-[68px] h-[68px] rounded-[20px]",
} as const;

/**
 * Bespoke precision geometric app logo — layered frosted & sculpted white
 * conversation planes over a single-accent electric indigo squircle.
 */
function BrandMarkComponent({ size = "md", className }: BrandMarkProps) {
  const uid = useId();
  const bgId = `logo-bg-${uid}`;
  const sheenId = `logo-sheen-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative inline-flex items-center justify-center shadow-float select-none shrink-0 overflow-hidden",
        SIZE_MAP[size],
        className
      )}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <linearGradient
            id={bgId}
            x1="8"
            y1="4"
            x2="56"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#5E76FF" />
            <stop offset="52%" stopColor="#4862FA" />
            <stop offset="100%" stopColor="#354EE6" />
          </linearGradient>
          <radialGradient
            id={sheenId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(20 12) rotate(55) scale(44 48)"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
        <rect width="64" height="64" rx="16" fill={`url(#${sheenId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="15.25"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />

        {/* Back frosted conversation layer */}
        <path
          d="M30 14.5H43.5C47.9183 14.5 51.5 18.0817 51.5 22.5V27C51.5 31.4183 47.9183 35 43.5 35H42.25V39.15C42.25 40.02 41.22 40.48 40.57 39.9L35.1 35H30C25.5817 35 22 31.4183 22 27V22.5C22 18.0817 25.5817 14.5 30 14.5Z"
          fill="#FFFFFF"
          fillOpacity="0.34"
        />

        {/* Front pure white sculpted speech bubble */}
        <path
          d="M21 22.5H36.5C41.1944 22.5 45 26.3056 45 31V35.5C45 40.1944 41.1944 44 36.5 44H24.6L17.92 49.4C17.24 49.95 16.25 49.47 16.25 48.6V43.35C13.98 41.83 12.5 39.24 12.5 36.3V31C12.5 26.3056 16.3056 22.5 21 22.5Z"
          fill="#FFFFFF"
        />

        {/* Negative-space message rhythm bars */}
        <rect x="20.5" y="30" width="16" height="2.75" rx="1.375" fill="#4862FA" />
        <rect
          x="20.5"
          y="35.25"
          width="10.5"
          height="2.75"
          rx="1.375"
          fill="#4862FA"
          fillOpacity="0.55"
        />
      </svg>
    </div>
  );
}

export const BrandMark = memo(BrandMarkComponent);
