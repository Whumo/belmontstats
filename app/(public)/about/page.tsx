import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Database, Shield, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { schoolConfig } from "@/config/school.config";
import { MotionSection } from "@/components/motion-wrapper";

export const metadata: Metadata = {
  title: `About Belmont Stats | ${schoolConfig.fullName} Athletics`,
  description: `Volunteer stats crew operations, scraper sync details, and project history for Belmont Stats.`,
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 py-4">
      <MotionSection delay={0} className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-gray-500 uppercase hover:text-navy dark:text-gray-400 dark:hover:text-slate-100"
        >
          <ArrowLeft size={14} />
          Back to Home
        </Link>
        <span className="inline-flex items-center rounded-full border border-maroon/20 bg-maroon/5 px-3 py-1 font-mono text-xs font-semibold text-maroon dark:border-maroon-light/30 dark:bg-maroon-light/10 dark:text-maroon-light">
          Release 1.3 alpha
        </span>
      </MotionSection>

      <MotionSection
        delay={0.05}
        className="rounded-3xl border border-gray-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <h1 className="athletic-title text-3xl font-bold tracking-tight text-navy dark:text-slate-100 sm:text-4xl">
              About Belmont Stats
            </h1>
            <p className="max-w-2xl text-base text-gray-600 dark:text-gray-300">
              Schedules, box scores, rosters, and career numbers for Belmont
              High School varsity sports.
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-center rounded-2xl bg-navy p-4 text-white shadow-md">
            <Logo size={56} />
          </div>
        </div>
      </MotionSection>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <MotionSection
          delay={0.1}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy/10 text-navy dark:bg-navy/30 dark:text-blue-300">
            <Users size={20} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-navy dark:text-slate-100">
            Student stats crew
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Student managers and volunteer crews track game actions from the
            sideline. For soccer, field hockey, and lacrosse, crews chart goals,
            assists, shots on target, saves, and disciplinary cards.
          </p>
        </MotionSection>

        <MotionSection
          delay={0.15}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon/10 text-maroon dark:bg-maroon/30 dark:text-maroon-light">
            <Database size={20} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-navy dark:text-slate-100">
            Scraper syncs
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Game schedules and final scores sync with public sources,
            including MaxPreps and MileSplit, to confirm match slates, meet dates,
            and dual-meet track outcomes.
          </p>
        </MotionSection>

        <MotionSection
          delay={0.2}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
            <Shield size={20} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-navy dark:text-slate-100">
            Project history
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            Belmont Stats started in September 2026 to give Marauder athletes,
            parents, and alumni a single clean record of varsity athletics
            across fall, winter, and spring seasons.
          </p>
        </MotionSection>
      </section>

      <MotionSection
        delay={0.25}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="font-display text-xl font-bold tracking-tight text-navy dark:text-slate-100">
          How stat collection works
        </h2>
        <div className="space-y-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
          <p>
            During home games and selected away contests, student crew members
            record game actions with paper charts and handheld stat sheets. After
            the final whistle, designated crew members use game-specific PINs to
            submit line scores and individual totals into the system.
          </p>
          <p>
            Each sport family uses an interface tailored to its scoring flow:
            pitch shot charts for soccer, inning scorecards for baseball and softball,
            set tallies for volleyball, and match flight results for tennis.
          </p>
          <p>
            Track and field distance marks and times round to two decimal places to match official league measurements.
            Dual-meet team scores are recorded to reflect complete win and loss standings.
          </p>

        </div>
      </MotionSection>

      <MotionSection
        delay={0.3}
        className="rounded-2xl border border-gray-100 bg-gray-50 p-6 text-xs text-gray-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-gray-400"
      >
        <h3 className="font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-300">
          Community disclaimer
        </h3>
        <p className="mt-2 leading-relaxed">
          Belmont Stats is a student-run and volunteer-maintained community
          resource. It is not an official site of Belmont High School, the
          Belmont Public Schools district, or the Massachusetts Interscholastic
          Athletic Association (MIAA). Athlete names, jersey numbers, and game
          results reflect public varsity interscholastic competitions.
        </p>
      </MotionSection>
    </main>
  );
}
