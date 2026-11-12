"use client";

import { MessageSquarePlus } from "lucide-react";
import { motion } from "framer-motion";

interface FollowUpChipsProps {
  chips: string[];
  onSelect: (question: string) => void;
  disabled?: boolean;
}

export function FollowUpChips({
  chips,
  onSelect,
  disabled = false,
}: FollowUpChipsProps) {
  if (!chips || chips.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 pt-1">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
        <MessageSquarePlus size={13} className="text-maroon dark:text-rose-400" />
        <span>Suggested follow up questions:</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {chips.map((chip, index) => (
          <motion.button
            key={chip}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(chip)}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, delay: index * 0.05 }}
            className="group inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 shadow-2xs transition hover:border-maroon hover:bg-rose-50/40 hover:text-maroon disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-gray-300 dark:hover:border-rose-400 dark:hover:bg-slate-800 dark:hover:text-rose-300"
          >
            <span>{chip}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
