import { describe, expect, it } from "vitest";
import { detectInstallPlatform, getInstallInstructions } from "./installUtils";

describe("PWA install platform detection and guides", () => {
  it("detects iOS Safari on iPhone and desktop-mode iPad", () => {
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("ios-safari");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
        5,
      ),
    ).toBe("ios-safari");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("ios-browser");
  });

  it("detects Android Chromium vs other Android browsers", () => {
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe("android-chromium");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Android 14; Mobile; rv:126.0) Gecko/126.0 Firefox/126.0",
      ),
    ).toBe("android-other");
  });

  it("detects desktop Chromium, macOS Safari, and Firefox desktop", () => {
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0",
      ),
    ).toBe("desktop-chromium");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
        0,
      ),
    ).toBe("desktop-safari");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0",
      ),
    ).toBe("desktop-other");
  });

  it("returns actionable steps for every platform variant", () => {
    const platforms = [
      "ios-safari",
      "ios-browser",
      "android-chromium",
      "android-other",
      "desktop-safari",
      "desktop-chromium",
      "desktop-other",
    ] as const;

    for (const p of platforms) {
      const guide = getInstallInstructions(p);
      expect(guide.heading.length).toBeGreaterThan(0);
      expect(guide.steps.length).toBeGreaterThanOrEqual(2);
    }
  });
});
