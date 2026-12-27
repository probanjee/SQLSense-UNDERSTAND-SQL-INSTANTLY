"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Gauge, WifiOff } from "lucide-react";

type NetworkKind = "online" | "slow" | "offline";

interface ConnectionLike {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getConnection(): ConnectionLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: ConnectionLike }).connection;
}

function getSnapshot(): NetworkKind {
  if (typeof navigator === "undefined") return "online";
  if (navigator.onLine === false) return "offline";
  const conn = getConnection();
  if (
    conn?.saveData ||
    conn?.effectiveType === "slow-2g" ||
    conn?.effectiveType === "2g"
  ) {
    return "slow";
  }
  return "online";
}

function getServerSnapshot(): NetworkKind {
  return "online";
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const conn = getConnection();
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  conn?.addEventListener?.("change", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
    conn?.removeEventListener?.("change", callback);
  };
}

export function useNetworkStatus(): NetworkKind {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Sticky status strip alerting users to offline mode or slow connections.
 */
export function NetworkStatusStrip() {
  const status = useNetworkStatus();

  if (status === "online") return null;

  if (status === "offline") {
    return (
      <div
        role="status"
        className="bg-[#1f1b16] text-[#fdfbf7] border-b border-[rgba(255,255,255,0.12)]"
      >
        <div className="container py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <WifiOff
              className="w-4 h-4 text-[#f59e0b] shrink-0"
              strokeWidth={1.5}
            />
            <span>
              You are offline. Browser SQL parsing works locally, while saved
              history and auth sync require internet.
            </span>
          </div>
          <Link
            href="/offline"
            className="font-medium text-[#f59e0b] hover:underline shrink-0"
          >
            Connection status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="bg-[#fffbeb] text-[#92400e] border-b border-[#fde68a]"
    >
      <div className="container py-1.5 flex items-center gap-2 text-[12px]">
        <Gauge className="w-4 h-4 text-[#d97706] shrink-0" strokeWidth={1.5} />
        <span>
          Slow network detected — skeleton placeholders will hold your layout
          while cloud data loads.
        </span>
      </div>
    </div>
  );
}
