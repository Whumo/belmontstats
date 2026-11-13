"use client";

import { Sparkles } from "lucide-react";
import { motion } from "framer-motion";

interface AIOverviewSkeletonProps {
  query?: string | null;
}

export function AIOverviewSkeleton({ query }: AIOverviewSkeletonProps) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading AI Overview">
      {query && (
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-maroon/70 text-2xs font-bold text-white dark:bg-rose-900/70 dark:text-rose-200 animate-pulse">
            Q
          </span>
          <h2 className="text-base font-bold text-navy dark:text-white sm:text-lg">
            {query}
          </h2>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/30 via-white to-rose-50/20 p-5 shadow-sm dark:border-amber-500/20 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 sm:p-6"
      >
        {/* Shimmer sweep animation across the card */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent dark:via-white/5"
          animate={{ transform: ["translateX(-100%)", "translateX(100%)"] }}
          transition={{
            repeat: Infinity,
            duration: 1.8,
            ease: "easeInOut",
          }}
        />

        {/* Skeleton Header Badge */}
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 py-1 text-xs font-semibold tracking-wide text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
              <Sparkles size={13} className="text-amber-600 dark:text-amber-400 animate-spin" />
              <span>Generating AI Overview...</span>
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              Searching official schedules and box scores
            </span>
          </div>
        </div>

        {/* Skeleton Content Bars with Pulse */}
        <motion.div
          animate={{ opacity: [0.55, 0.95, 0.55] }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
          className="mt-3 space-y-2.5"
        >
          <div className="h-4 w-11/12 rounded-md bg-amber-100/70 dark:bg-slate-800" />
          <div className="h-4 w-full rounded-md bg-amber-100/60 dark:bg-slate-800/90" />
          <div className="h-4 w-4/5 rounded-md bg-amber-100/50 dark:bg-slate-800/80" />
          <div className="h-4 w-2/3 rounded-md bg-amber-100/40 dark:bg-slate-800/70" />
        </motion.div>

        {/* Skeleton Entity Grid Preview */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 pt-4 border-t border-gray-100 dark:border-slate-800 sm:grid-cols-2">
          <motion.div
            animate={{ opacity: [0.5, 0.9, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut", delay: 0.15 }}
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white/60 p-3 dark:border-slate-800/70 dark:bg-slate-900/60"
          >
            <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200/80 dark:bg-slate-800" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-3/4 rounded-md bg-gray-200/80 dark:bg-slate-800" />
              <div className="h-2.5 w-1/2 rounded-md bg-gray-100 dark:bg-slate-800/60" />
            </div>
          </motion.div>

          <motion.div
            animate={{ opacity: [0.5, 0.9, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut", delay: 0.3 }}
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white/60 p-3 dark:border-slate-800/70 dark:bg-slate-900/60"
          >
            <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200/80 dark:bg-slate-800" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 rounded-md bg-gray-200/80 dark:bg-slate-800" />
              <div className="h-2.5 w-2/5 rounded-md bg-gray-100 dark:bg-slate-800/60" />
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
