import { describe, expect, it } from "vitest";
import { schoolConfig } from "@/config/school.config";

/**
 * WCAG 2.1 relative luminance calculation
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
function sRGBtoLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex: string): [number, number, number] {
  const cleanHex = hex.replace("#", "");
  const num = parseInt(cleanHex, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (
    0.2126 * sRGBtoLinear(r) +
    0.7152 * sRGBtoLinear(g) +
    0.0722 * sRGBtoLinear(b)
  );
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Theme & Brand Assets", () => {
  it("populates schoolConfig.heroImages with action photos in /images/hero/", () => {
    expect(schoolConfig.heroImages.length).toBeGreaterThanOrEqual(3);
    for (const img of schoolConfig.heroImages) {
      expect(img).toMatch(/^\/images\/hero\/hero-\d+\.jpg$/);
    }
  });

  it("verifies Marauder brand colors in schoolConfig", () => {
    expect(schoolConfig.colors.primary.toUpperCase()).toBe("#0A1F44");
    expect(schoolConfig.colors.secondary.toUpperCase()).toBe("#6B0F1A");
  });

  describe("WCAG AA Contrast Compliance for Loss Badges", () => {
    it("satisfies WCAG AA contrast (>= 4.5:1) for light mode card loss badge (#b91c1c on #fef2f2)", () => {
      const ratio = contrastRatio("#b91c1c", "#fef2f2");
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeCloseTo(5.91, 1);
    });

    it("satisfies WCAG AA contrast (>= 4.5:1) for light mode compact loss row (#b91c1c on #ffffff)", () => {
      const ratio = contrastRatio("#b91c1c", "#ffffff");
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeCloseTo(6.47, 1);
    });

    it("satisfies WCAG AA contrast (>= 4.5:1) for dark mode card loss badge (#f87171 on #450a0a)", () => {
      const ratio = contrastRatio("#f87171", "#450a0a");
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeCloseTo(5.84, 1);
    });

    it("satisfies WCAG AA contrast (>= 4.5:1) for dark mode compact loss row (#f87171 on #0f1d36)", () => {
      const ratio = contrastRatio("#f87171", "#0f1d36");
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeCloseTo(6.08, 1);
    });
  });
});
