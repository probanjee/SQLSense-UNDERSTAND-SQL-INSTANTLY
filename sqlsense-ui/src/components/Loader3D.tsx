"use client";

import Link from "next/link";

interface Loader3DProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    boxPx: 26,
    halfPx: 13,
    orbitPx: 38,
    stageHeight: "h-9 w-9",
    iconText: "text-[9px]",
  },
  md: {
    boxPx: 48,
    halfPx: 24,
    orbitPx: 74,
    stageHeight: "h-20 w-20",
    iconText: "text-[14px]",
  },
  lg: {
    boxPx: 72,
    halfPx: 36,
    orbitPx: 112,
    stageHeight: "h-32 w-32",
    iconText: "text-[20px]",
  },
} as const;

/**
 * Pure-CSS 3D isometric SQLSense cube with orbiting telemetry ring and synced ground shadow.
 * Zero WebGL overhead so it renders instantaneously on slow networks.
 */
export function Loader3D({ size = "md", className = "" }: Loader3DProps) {
  const cfg = SIZE_CONFIG[size];
  const half = `${cfg.halfPx}px`;

  const faces: Array<{ transform: string; variant: "dark" | "amber" | "cobalt" }> = [
    { transform: `translateZ(${half})`, variant: "dark" },
    { transform: `rotateY(180deg) translateZ(${half})`, variant: "dark" },
    { transform: `rotateY(90deg) translateZ(${half})`, variant: "amber" },
    { transform: `rotateY(-90deg) translateZ(${half})`, variant: "cobalt" },
    { transform: `rotateX(90deg) translateZ(${half})`, variant: "dark" },
    { transform: `rotateX(-90deg) translateZ(${half})`, variant: "amber" },
  ];

  return (
    <div
      className={`sqlsense-scene-3d relative inline-flex flex-col items-center justify-center select-none ${cfg.stageHeight} ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Orbiting 3D ring */}
      {size !== "sm" && (
        <div
          className="sqlsense-orbit-spin absolute rounded-full border-2 border-[#f59e0b]/45 pointer-events-none"
          style={{ width: cfg.orbitPx, height: cfg.orbitPx }}
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#f59e0b] shadow-sm" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#1d4ed8] shadow-sm" />
        </div>
      )}

      {/* Floating + Spinning 3D SQL Cube */}
      <div className="sqlsense-float-3d relative flex items-center justify-center">
        <div
          className="sqlsense-cube-spin relative"
          style={{ width: cfg.boxPx, height: cfg.boxPx }}
        >
          {faces.map((face, idx) => {
            const bgClass =
              face.variant === "amber"
                ? "bg-gradient-to-br from-[#fbbf24] to-[#d97706] border-[#92400e]/30 text-[#1f1b16]"
                : face.variant === "cobalt"
                  ? "bg-gradient-to-br from-[#2563eb] to-[#1e40af] border-[#1e3a8a]/40 text-white"
                  : "bg-gradient-to-br from-[#2b2620] to-[#14110e] border-[#f59e0b]/35 text-[#fdfbf7]";

            return (
              <div
                key={idx}
                className={`absolute inset-0 rounded-[20%] border flex items-center justify-center font-mono font-bold shadow-inner ${bgClass} ${cfg.iconText}`}
                style={{
                  transform: face.transform,
                  backfaceVisibility: "visible",
                }}
              >
                {idx === 0 && (
                  <span className="tracking-tight">
                    <span className="text-[#fdfbf7]">&lt;</span>
                    <span className="text-[#f59e0b]">≡</span>
                    <span className="text-[#fdfbf7]">&gt;</span>
                  </span>
                )}
                {idx === 1 && <span>SQL</span>}
                {idx === 2 && <span>{`{ }`}</span>}
                {idx === 3 && <span>AST</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Synced 3D Ground Shadow */}
      {size !== "sm" && (
        <div
          className="sqlsense-shadow-3d mt-2 rounded-full bg-[#1f1b16]/35 blur-[3px]"
          style={{ width: Math.round(cfg.boxPx * 0.85), height: 7 }}
        />
      )}
    </div>
  );
}

interface Loading3DStageProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
  showHomeLink?: boolean;
}

/**
 * Full 3D loading stage for slow network page holds, transitions, or /loading-3d.
 */
export function Loading3DStage({
  title = "Preparing your SQLSense workspace...",
  subtitle = "Parsing engines and schemas are initializing smoothly on a warm-paper canvas.",
  compact = false,
  showHomeLink = false,
}: Loading3DStageProps) {
  return (
    <div
      role="status"
      aria-label={title}
      className={
        compact
          ? "surface-card p-6 sm:p-8 text-center"
          : "min-h-[calc(100vh-200px)] flex items-center justify-center py-12 px-4"
      }
    >
      <div
        className={
          compact
            ? "max-w-md mx-auto flex flex-col items-center"
            : "surface-card p-8 sm:p-10 max-w-md w-full text-center flex flex-col items-center"
        }
      >
        <div className="relative mb-5 px-8 py-6 rounded-2xl bg-gradient-to-b from-[#f7f4ee] to-[#efe9df] border border-[rgba(31,27,22,0.1)] shadow-inner flex flex-col items-center">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7b7266] mb-3">
            &lt; SQLSense 3D Engine /&gt;
          </span>
          <Loader3D size="lg" />
        </div>

        <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[#1f1b16]">
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a]">
          {subtitle}
        </p>

        {/* Sweeping Progress Bar */}
        <div
          className="mt-6 w-full max-w-xs h-2 rounded-full bg-[#efe9df] overflow-hidden border border-[rgba(31,27,22,0.08)] relative"
          aria-hidden="true"
        >
          <div className="sqlsense-sweep-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#1d4ed8]" />
        </div>

        {showHomeLink && (
          <Link
            href="/"
            className="mt-6 btn-secondary h-9 px-4 text-[13px] rounded-full"
          >
            Back to workbench
          </Link>
        )}
      </div>
    </div>
  );
}
