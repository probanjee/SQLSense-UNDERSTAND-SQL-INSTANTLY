"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Download, Monitor, Share, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import {
  BeforeInstallPromptEvent,
  detectInstallPlatform,
  getInstallInstructions,
  InstallPlatform,
  isRunningStandalone,
} from "@/features/pwa/installUtils";

interface PwaSnapshot {
  canPrompt: boolean;
  isInstalled: boolean;
}

const SERVER_SNAPSHOT: PwaSnapshot = {
  canPrompt: false,
  isInstalled: false,
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
let initialized = false;
let cachedSnapshot: PwaSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function notifyListeners() {
  cachedSnapshot = {
    canPrompt: deferredPrompt !== null,
    isInstalled: installedFlag || isRunningStandalone(),
  };
  for (const listener of listeners) {
    listener();
  }
}

function initPwaListeners() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  installedFlag = isRunningStandalone();
  cachedSnapshot = {
    canPrompt: deferredPrompt !== null,
    isInstalled: installedFlag,
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Service worker registration can fail on unsupported/private contexts; install guide remains available.
    });
  }

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installedFlag = true;
    notifyListeners();
    toast.success("SQLSense installed as a web app.");
  });

  const mediaQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: standalone)")
      : null;
  mediaQuery?.addEventListener?.("change", notifyListeners);
}

function subscribePwa(listener: () => void) {
  initPwaListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getPwaSnapshot(): PwaSnapshot {
  initPwaListeners();
  return cachedSnapshot;
}

function getServerSnapshot(): PwaSnapshot {
  return SERVER_SNAPSHOT;
}

interface InstallAppButtonProps {
  compact?: boolean;
  className?: string;
}

/**
 * Smart PWA install trigger: launches the native browser install prompt on Chromium
 * mobile/desktop devices, and provides OS-specific install steps on Safari/other browsers.
 */
export function InstallAppButton({
  compact = false,
  className = "",
}: InstallAppButtonProps) {
  const { canPrompt, isInstalled } = useSyncExternalStore(
    subscribePwa,
    getPwaSnapshot,
    getServerSnapshot,
  );
  const [installing, setInstalling] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("desktop-chromium");

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGuideOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guideOpen]);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (choice.outcome === "accepted") {
          installedFlag = true;
          toast.success("Installing SQLSense web app...");
        } else {
          toast("Installation cancelled. You can install anytime from the header.");
        }
        notifyListeners();
      } catch {
        setPlatform(
          detectInstallPlatform(
            navigator.userAgent,
            navigator.maxTouchPoints || 0,
          ),
        );
        setGuideOpen(true);
      } finally {
        setInstalling(false);
      }
      return;
    }

    setPlatform(
      detectInstallPlatform(navigator.userAgent, navigator.maxTouchPoints || 0),
    );
    setGuideOpen(true);
  };

  const guide = getInstallInstructions(platform);
  const isMobilePlatform =
    platform === "ios-safari" ||
    platform === "ios-browser" ||
    platform === "android-chromium" ||
    platform === "android-other";

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={installing}
        title="Download SQLSense as a web app on phone, tablet, or desktop"
        aria-label={
          canPrompt
            ? "Install SQLSense web app"
            : "Get instructions to install SQLSense web app"
        }
        className={`btn-secondary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 disabled:opacity-50 ${
          compact
            ? "h-8 px-2.5 text-[12px]"
            : "h-9 px-3 text-[13px]"
        } ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
        <span className="whitespace-nowrap">
          {installing ? "Installing..." : compact ? "Install" : "Install app"}
        </span>
      </button>

      {guideOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f1b16]/45 backdrop-blur-[1px]"
            onClick={() => setGuideOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-app-dialog-title"
              className="w-full max-w-md surface-card p-6 shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[rgba(31,27,22,0.1)]">
                <div className="flex items-center gap-3">
                  <Image
                    src="/icons/icon-192.png"
                    alt="SQLSense app icon"
                    width={44}
                    height={44}
                    unoptimized
                    className="w-11 h-11 rounded-xl shrink-0"
                  />
                  <div>
                    <h2
                      id="install-app-dialog-title"
                      className="text-[18px] font-medium text-[#1f1b16]"
                    >
                      {guide.heading}
                    </h2>
                    <p className="text-[13px] text-[#5e554a] mt-0.5">
                      {guide.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Close install instructions"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <ol className="mt-4 space-y-3">
                {guide.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-[12px] font-medium text-[#1f1b16] bg-[#efe9df] border border-[rgba(31,27,22,0.1)] rounded-md px-2 py-0.5 tabular-nums shrink-0 mt-0.5">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[14px] leading-[1.55] text-[#1f1b16]">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-5 p-3 rounded-lg bg-[#f7f4ee] border border-[rgba(31,27,22,0.08)] flex items-center gap-2.5 text-[12px] text-[#5e554a]">
                {isMobilePlatform ? (
                  platform === "ios-safari" ? (
                    <Share
                      className="w-4 h-4 text-[#1d4ed8] shrink-0"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <Smartphone
                      className="w-4 h-4 text-[#1d4ed8] shrink-0"
                      strokeWidth={1.5}
                    />
                  )
                ) : (
                  <Monitor
                    className="w-4 h-4 text-[#1d4ed8] shrink-0"
                    strokeWidth={1.5}
                  />
                )}
                <span>
                  Installed web apps launch in a standalone window and continue
                  parsing SELECT queries offline.
                </span>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="btn-primary h-9 px-4 text-[13px]"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
