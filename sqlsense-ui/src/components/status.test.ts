import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { STATUS_PRESETS, StatusPageKind } from "./StatusPageView";

const EXPECTED_KINDS: StatusPageKind[] = [
  "404",
  "500",
  "access-denied",
  "auth-required",
  "maintenance",
  "offline",
  "rate-limited",
  "no-queries",
  "executing",
  "success",
  "coming-soon",
  "error",
];

describe("Custom status pages & artwork assets", () => {
  it("defines all 12 custom status presets and backs every illustration PNG on disk", () => {
    expect(Object.keys(STATUS_PRESETS).sort()).toEqual([...EXPECTED_KINDS].sort());

    const publicDir = path.resolve(import.meta.dirname, "../../public");
    for (const kind of EXPECTED_KINDS) {
      const preset = STATUS_PRESETS[kind];
      expect(preset.title.trim().length).toBeGreaterThan(2);
      expect(preset.description.trim().length).toBeGreaterThan(5);

      const assetPath = path.join(publicDir, preset.imagePath.replace(/^\//, ""));
      expect(
        fs.existsSync(assetPath),
        `Missing status illustration file: ${assetPath}`,
      ).toBe(true);
    }
  });
});
