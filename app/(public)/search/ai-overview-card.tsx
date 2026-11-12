"use client";

import Link from "next/link";
import { Sparkles, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

interface AIOverviewCardProps {
  overview: string;
  sourceUrl?: string | null;
}

export function AIOverviewCard({ overview, sourceUrl }: AIOverviewCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/30 via-white to-rose-50/20 p-5 shadow-sm dark:border-amber-500/20 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 py-1 text-xs font-semibold tracking-wide text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
            <Sparkles size={13} className="text-amber-600 dark:text-amber-400" />
            AI Overview
          </span>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            Synthesized from official team stats
          </span>
        </div>
      </div>

      <div className="mt-1 space-y-3 text-sm leading-relaxed text-gray-800 dark:text-gray-200 sm:text-base">
        <p className="whitespace-pre-line font-normal">{overview}</p>
      </div>

      {sourceUrl && (
        <div className="mt-4 flex items-center pt-3 border-t border-gray-100 dark:border-slate-800">
          <Link
            href={sourceUrl}
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-maroon hover:text-maroon-dark hover:underline dark:text-rose-400 dark:hover:text-rose-300"
          >
            <span>View official record</span>
            <ExternalLink size={13} />
          </Link>
        </div>
      )}
    </motion.div>
  );
}
