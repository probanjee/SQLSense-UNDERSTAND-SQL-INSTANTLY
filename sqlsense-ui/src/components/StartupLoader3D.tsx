"use client";

import { useEffect, useState } from "react";
import { Loading3DStage } from "@/components/Loader3D";

/**
 * Full-screen centered 3D loading overlay shown at the beginning of a fresh page load,
 * fading cleanly into the application once hydration and document load finish.
 */
export function StartupLoader3D() {
  const [phase, setPhase] = useState<"visible" | "fading" | "gone">("visible");

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let fadeTimer = 0;
    let removeTimer = 0;

    const startExit = () => {
      const holdMs = prefersReducedMotion ? 50 : 650;
      fadeTimer = window.setTimeout(() => {
        setPhase("fading");
        removeTimer = window.setTimeout(() => {
          setPhase("gone");
        }, 320);
      }, holdMs);
    };

    if (document.readyState === "complete") {
      startExit();
    } else {
      window.addEventListener("load", startExit, { once: true });
    }

    return () => {
      window.removeEventListener("load", startExit);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === "gone") {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Loading SQLSense"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#f7f4ee]/95 backdrop-blur-sm px-4 transition-opacity duration-300 ${
        phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="w-full max-w-md">
        <Loading3DStage
          compact
          title="Loading SQLSense..."
          subtitle="Initializing your SQL workbench, visual execution pipeline, and workspace."
        />
      </div>
    </div>
  );
}
