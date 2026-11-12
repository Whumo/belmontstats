import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const projectRoot = path.resolve(import.meta.dirname, "../..");

describe("Framer Motion & Lively Home Page Integration", () => {
  it("verifies framer-motion is installed in package.json dependencies", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8"),
    );
    expect(pkg.dependencies).toHaveProperty("framer-motion");
    expect(pkg.version).toBe("1.3.0-alpha");
  });

  it("verifies HeroSlideshow uses AnimatePresence and motion from framer-motion", () => {
    const slideshowPath = path.join(
      projectRoot,
      "components/hero-slideshow.tsx",
    );
    const content = fs.readFileSync(slideshowPath, "utf-8");
    expect(content).toContain('import { AnimatePresence, motion } from "framer-motion"');
    expect(content).toContain("<AnimatePresence");
    expect(content).toContain("<motion.div");
    expect(content).toContain("initial={{ opacity: 0 }}");
    expect(content).toContain("animate={{ opacity: 1 }}");
    expect(content).toContain("exit={{ opacity: 0 }}");
  });

  it("verifies motion-wrapper exports MotionSection and MotionDiv client helpers", () => {
    const motionWrapperPath = path.join(
      projectRoot,
      "components/motion-wrapper.tsx",
    );
    expect(fs.existsSync(motionWrapperPath)).toBe(true);
    const content = fs.readFileSync(motionWrapperPath, "utf-8");
    expect(content).toContain('"use client"');
    expect(content).toContain("export function MotionSection");
    expect(content).toContain("export function MotionDiv");
    expect(content).toContain("motion.section");
    expect(content).toContain("motion.div");
  });

  it("verifies home page integrates motion entrance animations across sections", () => {
    const homePath = path.join(projectRoot, "app/(public)/page.tsx");
    const content = fs.readFileSync(homePath, "utf-8");
    expect(content).toContain("MotionSection");
    expect(content).toContain("MotionDiv");
    expect(content).toContain("<HeroSlideshow");
    expect(content).toContain("<RecentResultsStrip");
    expect(content).toContain("<UpcomingSchedule");
    expect(content).toContain("Active Teams");
  });

  it("verifies RecentResultsStrip renders win, loss, and tie badges with WCAG AA tokens", () => {
    const stripPath = path.join(
      projectRoot,
      "components/recent-results-strip.tsx",
    );
    const content = fs.readFileSync(stripPath, "utf-8");
    expect(content).toContain("border-red-200 bg-red-100 font-mono text-xs font-bold text-red-700");
    expect(content).toContain("dark:border-red-900/60 dark:bg-red-950/80 dark:text-red-400");
    expect(content).toContain("bg-emerald-100 font-mono text-xs font-bold text-emerald-800");
    expect(content).toContain("bg-amber-100 font-mono text-xs font-bold text-amber-800");
  });

  it("verifies UpcomingSchedule renders upcoming events with clean sport labels and dates", () => {
    const schedulePath = path.join(
      projectRoot,
      "components/upcoming-schedule.tsx",
    );
    const content = fs.readFileSync(schedulePath, "utf-8");
    expect(content).toContain("Upcoming Games");
    expect(content).toContain("No upcoming games on the schedule");
    expect(content).toContain("Game details");
  });

  describe("Humanizer Audit (SKILL.md Compliance)", () => {
    const filesToAudit = [
      path.join(projectRoot, "app/(public)/about/page.tsx"),
      path.join(projectRoot, "app/(public)/page.tsx"),
      path.join(projectRoot, "components/recent-results-strip.tsx"),
      path.join(projectRoot, "components/upcoming-schedule.tsx"),
      path.join(projectRoot, "components/hero-slideshow.tsx"),
    ];

    it("verifies user-facing copy contains no em dashes (—), en dashes (–), or double hyphens (--)", () => {
      for (const filePath of filesToAudit) {
        const content = fs.readFileSync(filePath, "utf-8");
        // Check for em dashes or en dashes outside comments/code
        // In JSX text, neither — nor – should be present
        expect(content).not.toContain("—");
        expect(content).not.toContain("–");
        expect(content).not.toContain(" -- ");
      }
    });

    it("verifies copy contains no AI robotic filler words or clichés", () => {
      const bannedWords = [
        "delve",
        "testament",
        "pivotal",
        "landscape",
        "beacon",
        "rich tapestry",
        "tapestry",
        "groundbreaking",
        "revolutionize",
        "nestled",
      ];
      for (const filePath of filesToAudit) {
        const content = fs.readFileSync(filePath, "utf-8").toLowerCase();
        for (const word of bannedWords) {
          expect(content).not.toContain(word);
        }
      }
    });

    it("verifies About page includes authentic student stats crew details and 1.3 alpha badge", () => {
      const aboutContent = fs.readFileSync(
        path.join(projectRoot, "app/(public)/about/page.tsx"),
        "utf-8",
      );
      expect(aboutContent).toContain("Release 1.3 alpha");
      expect(aboutContent).toContain("Student managers and volunteer crews");
      expect(aboutContent).toContain("MaxPreps and MileSplit");
      expect(aboutContent).toContain("Community disclaimer");
      expect(aboutContent).toContain("Track and field distance marks and times round to two decimal places");
    });
  });
});
