"use client";

import Link from "next/link";
import { User, Shield, Calendar, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import type { AIOverviewEntityCard } from "@/lib/ai-search/types";

interface EntityCardGridProps {
  entities: AIOverviewEntityCard[];
}

export function EntityCardGrid({ entities }: EntityCardGridProps) {
  if (!entities || entities.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
          Related Records
        </h3>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          {entities.length} {entities.length === 1 ? "page" : "pages"} found
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {entities.map((entity, index) => (
          <motion.div
            key={`${entity.kind}-${entity.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.08 }}
          >
            <Link
              href={entity.url}
              className="group flex h-full flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition hover:border-maroon hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-400"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700 capitalize dark:bg-slate-800 dark:text-gray-300">
                    {entity.kind === "athlete" && <User size={12} className="text-maroon dark:text-rose-400" />}
                    {entity.kind === "team" && <Shield size={12} className="text-navy dark:text-blue-400" />}
                    {entity.kind === "game" && <Calendar size={12} className="text-emerald-700 dark:text-emerald-400" />}
                    {entity.kind === "game" ? "Box Score" : entity.kind}
                  </span>
                  <ArrowRight
                    size={14}
                    className="text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-maroon dark:text-gray-500 dark:group-hover:text-rose-400"
                  />
                </div>

                <div className="mt-2.5">
                  <h4 className="text-sm font-bold text-gray-900 group-hover:text-maroon dark:text-white dark:group-hover:text-rose-400">
                    {entity.kind === "athlete" && entity.name}
                    {entity.kind === "team" && entity.name}
                    {entity.kind === "game" && (entity.eventName || `vs. ${entity.opponent}`)}
                  </h4>

                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    {entity.kind === "athlete" && (
                      entity.sportLabel || (entity.grade ? `Grade ${entity.grade}` : "Varsity Athlete")
                    )}
                    {entity.kind === "team" && entity.seasonLabel}
                    {entity.kind === "game" && `${entity.date} · vs. ${entity.opponent}`}
                  </p>
                </div>
              </div>

              {entity.statHighlight && (
                <div className="mt-3 rounded-md bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:bg-slate-800/80 dark:text-gray-200">
                  {entity.statHighlight}
                </div>
              )}
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
