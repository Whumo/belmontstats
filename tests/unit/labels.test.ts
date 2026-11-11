import { describe, expect, it } from "vitest";
import { formatDuration, formatOpponentName } from "@/lib/game/labels";

describe("formatOpponentName", () => {
  it("suppresses the home state's suffix", () => {
    expect(formatOpponentName("Weston (MA)")).toBe("Weston");
  });

  it("keeps an out-of-state suffix", () => {
    expect(formatOpponentName("Exeter (NH)")).toBe("Exeter (NH)");
  });

  it("is case-insensitive on the state code", () => {
    expect(formatOpponentName("Weston (ma)")).toBe("Weston");
  });

  it("leaves a name with no suffix unchanged", () => {
    expect(formatOpponentName("Weston")).toBe("Weston");
  });
});

describe("formatDuration", () => {
  it("formats a sub-minute time", () => {
    expect(formatDuration(45.67)).toBe("0:45.67");
  });

  it("formats a multi-minute time", () => {
    expect(formatDuration(1245.67)).toBe("20:45.67");
  });

  it("formats an hour-plus time", () => {
    expect(formatDuration(3725)).toBe("1:02:05.00");
  });

  it("pads sub-10 seconds with a leading zero", () => {
    expect(formatDuration(65)).toBe("1:05.00");
  });
});
