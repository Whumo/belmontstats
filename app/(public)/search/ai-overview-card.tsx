"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

interface AIOverviewCardProps {
  overview: string;
  sourceUrl?: string | null;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-navy dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-maroon dark:bg-slate-800 dark:text-rose-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href && href.startsWith("/")) {
        return (
          <Link
            key={idx}
            href={href}
            className="font-semibold text-maroon underline decoration-maroon/40 underline-offset-2 hover:decoration-maroon dark:text-rose-400"
          >
            {label}
          </Link>
        );
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  function flushList(keyPrefix: string) {
    if (!listItems) return;
    const ListTag = listItems.ordered ? "ol" : "ul";
    const listClass = listItems.ordered
      ? "ml-5 list-decimal space-y-1.5"
      : "ml-5 list-disc space-y-1.5";
    elements.push(
      <ListTag key={keyPrefix} className={listClass}>
        {listItems.items.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineMarkdown(item)}
          </li>
        ))}
      </ListTag>,
    );
    listItems = null;
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${index}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listItems && listItems.ordered) {
        flushList(`list-${index}`);
      }
      if (!listItems) {
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(bulletMatch[1]!);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listItems && !listItems.ordered) {
        flushList(`list-${index}`);
      }
      if (!listItems) {
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(orderedMatch[1]!);
      return;
    }

    flushList(`list-${index}`);

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      elements.push(
        <h3
          key={`h-${index}`}
          className="pt-1 font-display text-sm font-bold tracking-wide text-navy uppercase dark:text-white"
        >
          {renderInlineMarkdown(headingMatch[2]!)}
        </h3>,
      );
      return;
    }

    elements.push(
      <p key={`p-${index}`} className="leading-relaxed font-normal">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });

  flushList("list-final");
  return elements;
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

      <div className="mt-1 space-y-2.5 text-sm leading-relaxed text-gray-800 dark:text-gray-200 sm:text-base">
        {renderMarkdownBlocks(overview)}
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
