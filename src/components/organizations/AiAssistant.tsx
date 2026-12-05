import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { aiService, type AiResult } from "../../services/ai";
import { IconAi } from "../icons";
import { Spinner } from "../common/ui";

interface Msg {
  role: "user" | "assistant";
  content: string;
  sources?: { title: string; url: string }[];
}

const ORG_SUGGESTIONS = [
  "What services does this organization provide?",
  "Summarize recent activity",
  "What events has it announced?",
  "Does it offer legal assistance?",
];

const DIRECTORY_SUGGESTIONS = [
  "Show me organizations offering counseling in Addis Ababa",
  "Which organizations help with legal aid?",
  "Where can I find shelter services?",
];

/**
 * SafePath AI — organization-specific assistant.
 * Only answers from actual published platform data and links to its sources.
 * Clearly reports when the AI key is not configured (the rest of the app works).
 */
export function AiAssistant({ orgSlug, mode = "chat", onClose }: { orgSlug?: string; mode?: "chat" | "directory"; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [notConfigured, setNotConfigured] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: (question: string) =>
      aiService.ask({
        question,
        orgSlug,
        mode: orgSlug ? "chat" : "chat",
        history: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    onSuccess: (result: AiResult) => {
      if (!result.configured) {
        setNotConfigured(true);
        return;
      }
      setMessages((m) => [...m, { role: "assistant", content: result.answer ?? "", sources: result.sources }]);
      setTimeout(() => listRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    },
    onError: (err: Error) => {
      setMessages((m) => [...m, { role: "assistant", content: err.message || "The AI service could not be reached." }]);
    },
  });

  const send = (question: string) => {
    const q = question.trim();
    if (!q || ask.isPending) return;
    setMessages((m) => [...m, { role: "user", content: q }]);
    setInput("");
    ask.mutate(q);
    setTimeout(() => listRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
  };

  return (
    <AnimatePresence>
      <motion.div
        className="ai-panel"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97 }}
        role="dialog"
        aria-label="SafePath AI assistant"
      >
        <div className="ai-header">
          <IconAi size={20} />
          <div style={{ flex: 1 }}>
            <h4>SafePath AI</h4>
            <span className="muted small">{orgSlug ? "Answers from this organization's published information" : "Recommends from the verified directory"}</span>
          </div>
          <button className="theme-toggle" onClick={onClose} aria-label="Close assistant">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="ai-messages" ref={listRef}>
          {messages.length === 0 && !notConfigured && (
            <div className="ai-bubble bot">
              {orgSlug
                ? "Ask me anything about this organization — I only use information SafePath has published, and I link to my sources."
                : "Describe what you need and I will recommend organizations from the verified directory."}
            </div>
          )}
          {notConfigured && (
            <div className="ai-bubble bot">
              The AI assistant is not configured on this deployment yet. Set{" "}
              <code>AI_API_KEY</code> (and optionally <code>AI_BASE_URL</code>/<code>AI_MODEL</code>) in the server
              environment and restart — everything else in SafePath keeps working. See the README for details.
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`ai-bubble ${m.role === "user" ? "user" : "bot"}`}>
              {m.content}
              {m.sources && m.sources.length > 0 && (
                <div className="ai-sources">
                  Sources:{" "}
                  {m.sources.slice(0, 4).map((s, j) => (
                    <span key={j}>
                      <Link to={s.url}>{s.title}</Link>
                      {j < Math.min(3, m.sources!.length - 1) ? ", " : ""}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {ask.isPending && (
            <div className="ai-bubble bot">
              <Spinner block />
            </div>
          )}
        </div>

        {messages.length === 0 && !notConfigured && (
          <div style={{ padding: "0 12px 8px", display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(orgSlug ? ORG_SUGGESTIONS : DIRECTORY_SUGGESTIONS).map((s) => (
              <button key={s} className="chip" style={{ fontSize: 12 }} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="ai-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            className="input"
            placeholder="Type your question…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={notConfigured}
            aria-label="Ask SafePath AI"
          />
          <button className="btn btn-primary" type="submit" disabled={ask.isPending || !input.trim()}>
            Ask
          </button>
        </form>
      </motion.div>
    </AnimatePresence>
  );
}
