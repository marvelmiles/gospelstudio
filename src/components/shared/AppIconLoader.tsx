import { useId } from "react";
import { cn } from "@/lib/utils";
import {
  APP_ICON_BLADES,
  APP_ICON_BLADE_SEAMS,
  APP_ICON_RING_GRADIENT,
  APP_ICON_RING_RADIUS,
  APP_ICON_RING_WIDTH,
  APP_ICON_SEAM_WIDTH,
  APP_ICON_VIEW_BOX,
  type IconGradient,
} from "@/lib/appIconArt";

interface AppIconLoaderProps {
  size?: number;
  label?: string;
  className?: string;
}

const SPIN_AROUND_CENTRE = "origin-center [transform-box:view-box]";

const useSvgIdPrefix = (): string => `app-icon-${useId().replace(/\W/g, "")}`;

const Gradient = ({ id, gradient }: { id: string; gradient: IconGradient }) => (
  <linearGradient
    id={id}
    gradientUnits="userSpaceOnUse"
    x1={gradient.x1}
    y1={gradient.y1}
    x2={gradient.x2}
    y2={gradient.y2}
  >
    {gradient.stops.map(([offset, color]) => (
      <stop key={offset} offset={offset} stopColor={color} />
    ))}
  </linearGradient>
);

export const AppIconLoader = ({
  size = 56,
  label = "Loading",
  className,
}: AppIconLoaderProps) => {
  const prefix = useSvgIdPrefix();
  const ringId = `${prefix}-ring`;
  const seamsId = `${prefix}-seams`;
  const bladeId = (key: string) => `${prefix}-blade-${key}`;

  return (
    <div
      role="status"
      aria-label={label}
      className={cn("shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox={APP_ICON_VIEW_BOX}
        width={size}
        height={size}
        aria-hidden
        className="overflow-visible"
      >
        <defs>
          {APP_ICON_BLADES.map((blade) => (
            <Gradient
              key={blade.key}
              id={bladeId(blade.key)}
              gradient={blade.gradient}
            />
          ))}
          <Gradient id={ringId} gradient={APP_ICON_RING_GRADIENT} />
          <mask
            id={seamsId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="512"
            height="512"
          >
            <rect width="512" height="512" fill="#fff" />
            <path
              d={APP_ICON_BLADE_SEAMS}
              fill="none"
              stroke="#000"
              strokeWidth={APP_ICON_SEAM_WIDTH}
              strokeLinecap="round"
            />
          </mask>
        </defs>

        <circle
          cx="256"
          cy="256"
          r={APP_ICON_RING_RADIUS}
          fill="none"
          stroke={`url(#${ringId})`}
          strokeWidth={APP_ICON_RING_WIDTH}
        />
        <g
          mask={`url(#${seamsId})`}
          className={cn(
            SPIN_AROUND_CENTRE,
            "animate-app-icon-fan motion-reduce:animation-duration-[4s]",
          )}
        >
          {APP_ICON_BLADES.map((blade) => (
            <path
              key={blade.key}
              d={blade.path}
              fill={`url(#${bladeId(blade.key)})`}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
