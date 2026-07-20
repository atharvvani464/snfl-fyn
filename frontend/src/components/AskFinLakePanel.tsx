"use client";

import { useState } from "react";

import { askFinLake } from "@/lib/api";
import type { ChatAnswer } from "@/lib/types";

const STARTER_QUESTIONS = [
  "What's our savings rate?",
  "What's our biggest spend category?",
  "How healthy are we?",
  "What's the cash flow trend and forecast?",
  "Are we over budget anywhere?",
];

type Message = {
  id: number;
  question: string;
  answer?: ChatAnswer;
  error?: string;
};

function engineBadge(answer: ChatAnswer) {
  if (answer.engine === "cortex") {
    return { text: "Live Cortex", tone: "border-cyan-300/20 bg-cyan-300/10 text-cyan-100" };
  }
  const dataLabel = answer.data_mode === "live" ? "live data" : "synthetic data";
  return { text: `Local reasoning · ${dataLabel}`, tone: "border-amber-300/20 bg-amber-300/10 text-amber-100" };
}

export function AskFinLakePanel() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  let nextId = messages.length;

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    const id = nextId + 1;
    setMessages((current) => [...current, { id, question: trimmed }]);
    setQuestion("");
    setPending(true);

    try {
      const answer = await askFinLake(trimmed);
      setMessages((current) => current.map((message) => (message.id === id ? { ...message, answer } : message)));
    } catch {
      setMessages((current) =>
        current.map((message) => (message.id === id ? { ...message, error: "Ask FinLake couldn't reach the backend. Try again." } : message)),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">GenAI copilot</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Ask FinLake</h2>
      <p className="mt-2 text-sm text-slate-300">
        Grounded in the current financial snapshot. Answers are labeled with whether they came from live Snowflake
        Cortex or the local reasoning engine.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {STARTER_QUESTIONS.map((starter) => (
          <button
            key={starter}
            type="button"
            onClick={() => void submit(starter)}
            disabled={pending}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-300/30 hover:bg-cyan-300/10 disabled:opacity-40"
          >
            {starter}
          </button>
        ))}
      </div>

      <div className="mt-5 max-h-[420px] space-y-4 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-black/15 p-4 text-sm text-slate-400">
            Ask a question about assets, spend, risk, cash flow, accounts, or budget variance.
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="space-y-2">
              <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 px-4 py-3 text-sm text-white">{message.question}</div>
              {message.answer ? (
                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] ${engineBadge(message.answer).tone}`}>
                      {engineBadge(message.answer).text}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-200">{message.answer.answer}</p>
                  {message.answer.citations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.answer.citations.map((citation) => (
                        <span key={citation} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-400">
                          {citation}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : message.error ? (
                <div className="rounded-2xl border border-rose-300/10 bg-rose-300/5 px-4 py-3 text-sm text-rose-200">{message.error}</div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-400">Thinking...</div>
              )}
            </div>
          ))
        )}
      </div>

      <form
        className="mt-5 flex gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(question);
        }}
      >
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about savings rate, top categories, risk, forecast..."
          className="flex-1 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-300/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || !question.trim()}
          className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/20 disabled:opacity-40"
        >
          Ask
        </button>
      </form>
    </article>
  );
}
