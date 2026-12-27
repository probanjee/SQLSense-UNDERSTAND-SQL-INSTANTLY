export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type InstallPlatform =
  | "ios-safari"
  | "ios-browser"
  | "android-chromium"
  | "android-other"
  | "desktop-safari"
  | "desktop-chromium"
  | "desktop-other";

export interface InstallGuide {
  heading: string;
  subtitle: string;
  steps: string[];
}

/** Detects device + browser category to tailor Web App install instructions. */
export function detectInstallPlatform(
  userAgent: string,
  maxTouchPoints = 0,
): InstallPlatform {
  const ua = userAgent || "";
  const isIpadOsDesktopUa = /macintosh/i.test(ua) && maxTouchPoints > 1;
  const isIos = /iphone|ipad|ipod/i.test(ua) || isIpadOsDesktopUa;

  if (isIos) {
    const isThirdPartyIos = /crios|fxios|edgios|opios/i.test(ua);
    if (!isThirdPartyIos && /safari/i.test(ua)) {
      return "ios-safari";
    }
    return "ios-browser";
  }

  if (/android/i.test(ua)) {
    const isFirefox = /firefox|fxios/i.test(ua);
    const isChromium =
      /(chrome|chromium|edga|edg|samsungbrowser|opr)/i.test(ua) && !isFirefox;
    return isChromium ? "android-chromium" : "android-other";
  }

  const isDesktopSafari =
    /safari/i.test(ua) && !/(chrome|crios|chromium|edg|opr|firefox|brave)/i.test(ua);
  if (isDesktopSafari) {
    return "desktop-safari";
  }

  if (/(chrome|chromium|edg|opr|brave)/i.test(ua)) {
    return "desktop-chromium";
  }

  return "desktop-other";
}

/** Returns platform-specific instructions when native install prompt isn't directly available. */
export function getInstallInstructions(platform: InstallPlatform): InstallGuide {
  switch (platform) {
    case "ios-safari":
      return {
        heading: "Install on iPhone or iPad",
        subtitle: "Add SQLSense to your Home Screen from Safari.",
        steps: [
          "Tap the Share icon (square with an upward arrow) in Safari's toolbar.",
          "Scroll the share sheet and tap Add to Home Screen.",
          "Tap Add in the top-right corner to install the SQLSense app.",
        ],
      };
    case "ios-browser":
      return {
        heading: "Install on iPhone or iPad",
        subtitle: "Use your browser's Share sheet or Safari to add to Home Screen.",
        steps: [
          "Tap the Share button in your browser toolbar and look for Add to Home Screen.",
          "If unavailable, open this page in Safari and choose Share → Add to Home Screen.",
        ],
      };
    case "android-chromium":
      return {
        heading: "Install on Android phone or tablet",
        subtitle: "Pin SQLSense as an app with no browser bars.",
        steps: [
          "Tap the browser menu button (⋮) in the top-right corner.",
          "Tap Install app or Add to Home screen, then confirm Install.",
        ],
      };
    case "android-other":
      return {
        heading: "Install on Android",
        subtitle: "Install through your browser menu or Chrome/Edge.",
        steps: [
          "Open your browser menu (⋮) and choose Install or Add to Home screen.",
          "For full standalone app support, open SQLSense in Chrome or Edge.",
        ],
      };
    case "desktop-safari":
      return {
        heading: "Install on Mac (Safari)",
        subtitle: "Add SQLSense directly to your macOS Dock.",
        steps: [
          "In Safari's menu bar, choose File → Add to Dock (or click the Share icon → Add to Dock).",
          "Click Add to run SQLSense in its own app window.",
        ],
      };
    case "desktop-chromium":
      return {
        heading: "Install on desktop",
        subtitle: "Run SQLSense in a standalone desktop window.",
        steps: [
          "Click the Install icon inside the right side of your address bar, or open Menu (⋮) → Cast, save, and share → Install page as app.",
          "Click Install to create a desktop/Start Menu/Dock shortcut.",
        ],
      };
    case "desktop-other":
      return {
        heading: "Install SQLSense as a desktop app",
        subtitle: "Open SQLSense in a browser with native Web App install support.",
        steps: [
          "Your current browser does not expose a native Web App installer.",
          "Open this URL in Chrome, Edge, or macOS Safari to install SQLSense to your desktop or Dock.",
        ],
      };
  }
}

/** Returns true when already running inside an installed standalone Web App window. */
export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayModeMatch =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayModeMatch || iosStandalone;
}
