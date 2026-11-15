"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ContextEntry, Seg, SearchApiResponse } from "@/lib/ai-search/types";
import { MAX_QUESTION_LENGTH } from "@/lib/ai-search/types";
import { KIND_LABEL, useAutocomplete } from "@/components/use-autocomplete";
import { SuggestionIcon } from "@/components/suggestion-icon";
import { DEFAULT_BANNER_IMAGE } from "@/lib/ui/banner";
import { WidgetView } from "./widgets";
import "./search.css";

interface Turn {
  id: number;
  question: string;
  state: "loading" | "done" | "error";
  status: string;
  response?: SearchApiResponse;
  error?: string;
}

interface Props {
  /** A shared `?q=` link: the question and its router answer, rendered by the server. */
  initialQuestion?: string;
  initialResponse?: SearchApiResponse;
  /** Router-answerable questions for the start screen. */
  suggestions: string[];
}

function statusFor(question: string): string {
  return /better|best at|which sport|stronger/i.test(question) ? "Weighing the numbers" : "Looking up Belmont's stats";
}

function SegText({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) =>
        s.href ? (
          <Link key={i} href={s.href}>
            {s.t}
          </Link>
        ) : s.b ? (
          <b key={i}>{s.t}</b>
        ) : (
          <span key={i}>{s.t}</span>
        ),
      )}
    </>
  );
}

function CopyLink({ question }: { question: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    const url = `${window.location.origin}/search?q=${encodeURIComponent(question)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this link", url);
    }
  }
  return (
    <button type="button" className="sx-copy" onClick={copy}>
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

function AnswerView({ turn }: { turn: Turn }) {
  if (turn.state === "loading") {
    return (
      <div className="sx-status" role="status">
        <i aria-hidden="true" />
        {turn.status}
      </div>
    );
  }
  if (turn.state === "error" || !turn.response) {
    return <p className="sx-error" role="alert">{turn.error ?? "Search is temporarily unavailable."}</p>;
  }
  const r = turn.response;
  const notice = r.kind === "decline" || r.kind === "limit" || r.kind === "clarify";
  return (
    <>
      {notice ? (
        <div className="sx-notice">
          <p>
            <SegText segs={r.sentence} />
          </p>
          {r.detail && <p>{r.detail}</p>}
        </div>
      ) : (
        <p className="sx-sentence">
          <SegText segs={r.sentence} />
        </p>
      )}
      {r.widget && <WidgetView widget={r.widget} />}
      {r.source && !notice && (
        <p className="sx-src">
          {r.kind === "judgment"
            ? "Written by Gemini from Belmont's recorded stats. Check the box score for anything important. "
            : "Answered from Belmont's recorded stats. "}
          Source: <Link href={r.source.href}>{r.source.label}</Link>.{" "}
          {r.shareQuery && <CopyLink question={r.shareQuery} />}
        </p>
      )}
    </>
  );
}

export function SearchChat({ initialQuestion, initialResponse, suggestions }: Props) {
  const [turns, setTurns] = useState<Turn[]>(() =>
    initialQuestion && initialResponse
      ? [{ id: 0, question: initialQuestion, state: "done", status: "", response: initialResponse }]
      : [],
  );
  const [input, setInput] = useState("");
  const { matches, lookup, clear } = useAutocomplete();
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = turns.some((t) => t.state === "loading");

  useEffect(() => {
    if (turns.length > 0 && !(turns.length === 1 && turns[0]!.id === 0)) {
      endRef.current?.scrollIntoView({ block: "end" });
    }
  }, [turns]);

  async function ask(raw: string) {
    const question = raw.trim().slice(0, MAX_QUESTION_LENGTH);
    if (!question || busy) return;
    const id = nextId.current++;
    // only entities from the last 3 answers, never answer text
    const context: ContextEntry[] = [...turns]
      .reverse()
      .map((t) => t.response?.context)
      .filter((c): c is ContextEntry => !!c)
      .slice(0, 3);
    setTurns((prev) => [...prev, { id, question, state: "loading", status: statusFor(question) }]);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, context }),
      });
      const data = (await res.json().catch(() => null)) as (SearchApiResponse & { message?: string }) | null;
      if (!res.ok || !data || !("sentence" in data)) {
        throw new Error(data?.message ?? "Search is temporarily unavailable.");
      }
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, state: "done", response: data } : t)));
    } catch (e) {
      const message = e instanceof Error ? e.message : "Search is temporarily unavailable.";
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, state: "error", error: message } : t)));
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = input;
    setInput("");
    clear();
    void ask(q);
  }

  // judgment suggestions are dropped from the start screen once the limit is hit; the start screen is router-only already
  const showBand = turns.length === 0;

  return (
    <div className="sx">
      {showBand && (
        <section className="sx-band" aria-label="Ask about Belmont sports">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={DEFAULT_BANNER_IMAGE} alt="" />
          <div className="in">
            <h1>Ask about Belmont sports</h1>
            <p className="sub">Scores, schedules and season stats for every varsity team.</p>
            <div className="sx-qs">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => void ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      <div className="sx-thread" aria-live="polite">
        {turns.map((t) => (
          <div key={t.id} style={{ display: "grid", gap: 18 }}>
            <div className="sx-q">{t.question}</div>
            <div className="sx-a">
              <AnswerView turn={t} />
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="sx-composer">
        <form onSubmit={submit} autoComplete="off" onKeyDown={(e) => { if (e.key === "Escape") clear(); }}>
          <div className="box">
            <ul className="sx-sug" role="listbox" aria-label="Suggestions" id="sx-sug-list" hidden={matches.length === 0}>
              {matches.map((m) => (
                <li key={`${m.kind}:${m.id}`} role="option" aria-selected="false">
                  {m.kind === "question" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setInput("");
                        clear();
                        void ask(m.label);
                      }}
                    >
                      <span>{m.label}</span>
                      {KIND_LABEL[m.kind] ? <small>{KIND_LABEL[m.kind]}</small> : <SuggestionIcon match={m} />}
                    </button>
                  ) : (
                    <Link href={m.url} onClick={clear}>
                      <span>{m.label}</span>
                      {KIND_LABEL[m.kind] ? <small>{KIND_LABEL[m.kind]}</small> : <SuggestionIcon match={m} />}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <input
              role="combobox"
              aria-expanded={matches.length > 0}
              aria-controls="sx-sug-list"
              aria-autocomplete="list"
              aria-label="Your question"
              placeholder="Ask about any team, game or player"
              enterKeyHint="send"
              maxLength={MAX_QUESTION_LENGTH}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                lookup(e.target.value);
              }}
            />
            <button type="submit" aria-label="Ask" disabled={busy || input.trim().length === 0}>
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
