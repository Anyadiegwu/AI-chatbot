"use client";

import React, { useState, useRef, useCallback, useEffect, KeyboardEvent } from "react";
import { v4 as uuidv4 } from "uuid";
import { Message, ChatHistory } from "./types";
import { streamAgent, invokeAgent } from "./agent";
import MessageBubble from "./components/MessageBubble";
import TypingIndicator from "./components/TypingIndicator";

const SUGGESTIONS = [
  "What can you help me with?",
  "Write a Python hello world",
  "Explain transformers simply",
  "Give me a productivity tip",
];

const TYPEWRITER_MS = 16;  
const CHARS_PER_TICK = 12;  

export default function ChatClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showTyping, setShowTyping] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const charQueueRef = useRef<string[]>([]);
  const drainIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeAgentIdRef = useRef<string | null>(null);
  const apiDoneRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTyping]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "22px";
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [input]);

  const startDrain = useCallback((agentId: string, onDone: () => void) => {
    if (drainIntervalRef.current) return; // already running

    drainIntervalRef.current = setInterval(() => {
      const batch = charQueueRef.current.splice(0, CHARS_PER_TICK).join("");

      if (batch.length > 0) {
        setMessages((p) =>
          p.map((m) =>
            m.id === agentId ? { ...m, content: m.content + batch } : m
          )
        );
      } else if (apiDoneRef.current) {
        clearInterval(drainIntervalRef.current!);
        drainIntervalRef.current = null;
        onDone();
      }
    }, TYPEWRITER_MS);
  }, []);

  const stopDrain = useCallback(() => {
    if (drainIntervalRef.current) {
      clearInterval(drainIntervalRef.current);
      drainIntervalRef.current = null;
    }
    charQueueRef.current = [];
    apiDoneRef.current = false;
    activeAgentIdRef.current = null;
  }, []);

  const buildHistory = useCallback((): ChatHistory[] => {
    const pairs: ChatHistory[] = [];
    const done = messages.filter((m) => !m.isStreaming && !m.isError);
    for (let i = 0; i + 1 < done.length; i += 2) {
      if (done[i].role === "user" && done[i + 1]?.role === "agent") {
        pairs.push({ human: done[i].content, ai: done[i + 1].content });
      }
    }
    return pairs;
  }, [messages]);

  const buildMessages = useCallback(
    (history: ChatHistory[], prompt: string) => {
      const msgs: { role: "user" | "assistant"; content: string }[] = [];
      for (const pair of history) {
        msgs.push({ role: "user", content: pair.human });
        msgs.push({ role: "assistant", content: pair.ai });
      }
      msgs.push({ role: "user", content: prompt });
      return msgs;
    },
    []
  );

  const addMsg = useCallback((role: Message["role"], content = "", extra: Partial<Message> = {}): string => {
    const id = uuidv4();
    setMessages((p) => [...p, { id, role, content, timestamp: new Date(), ...extra }]);
    return id;
  }, []);

  const updateMsg = useCallback((id: string, patch: Partial<Message>) => {
    setMessages((p) => p.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  // const appendMsg = useCallback((id: string, token: string) => {
  //   setMessages((p) => p.map((m) => (m.id === id ? { ...m, content: m.content + token } : m)));
  // }, []);

  const send = useCallback(async (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || isGenerating) return;

    setInput("");
    setIsGenerating(true);
    setShowTyping(true);

    const history = buildHistory();
    addMsg("user", prompt);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const agentId = addMsg("agent", "", { isStreaming: true });
    activeAgentIdRef.current = agentId;
    setShowTyping(false);

    charQueueRef.current = [];
    apiDoneRef.current = false;

    try {
      let got = false;

      try {
        const streamPayload = { messages: buildMessages(history, prompt) };

        startDrain(agentId, () => {
          updateMsg(agentId, { isStreaming: false });
          setIsGenerating(false);
          setShowTyping(false);
          abortRef.current = null;
          setTimeout(() => textareaRef.current?.focus(), 50);
        });

        for await (const token of streamAgent(streamPayload, ctrl.signal)) {
          if (ctrl.signal.aborted) break;
          for (const char of token) {
            charQueueRef.current.push(char);
          }
          got = true;
        }

        if (!got && !ctrl.signal.aborted) throw new Error("empty");

        apiDoneRef.current = true;

      } catch (streamErr) {
        console.error(streamErr)
        stopDrain();
        if (ctrl.signal.aborted) {
          updateMsg(agentId, { isStreaming: false });
          setIsGenerating(false);
          return;
        }

        setMessages((p) => p.filter((m) => m.id !== agentId));
        const fallbackId = addMsg("agent", "", { isStreaming: true });

        const result = await invokeAgent({ input: prompt, chat_history: history }, ctrl.signal);

        charQueueRef.current = result.split("");
        apiDoneRef.current = true;
        startDrain(fallbackId, () => {
          updateMsg(fallbackId, { isStreaming: false });
          setIsGenerating(false);
          setShowTyping(false);
          abortRef.current = null;
          setTimeout(() => textareaRef.current?.focus(), 50);
        });

        return; 
      }

    } catch (err) {
      stopDrain();
      if (!ctrl.signal.aborted) {
        const msg = err instanceof Error ? err.message : "Something went wrong.";
        updateMsg(agentId, { isStreaming: false, isError: true, content: msg });
        setIsGenerating(false);
        setShowTyping(false);
        abortRef.current = null;
      }
    }
  }, [input, isGenerating, buildHistory, buildMessages, addMsg, updateMsg, startDrain, stopDrain]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    stopDrain();
    setIsGenerating(false);
    setShowTyping(false);
    setMessages((p) =>
      p.map((m) =>
        m.isStreaming
          ? { ...m, isStreaming: false, content: m.content || "*stopped*" }
          : m
      )
    );
  }, [stopDrain]);

  const onKey = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }, [send]);

  const isEmpty = messages.length === 0 && !showTyping;

  return (
    <div className="layout">
      <header className="header">
        <div className="header-left">
          <div className={`header-dot${isGenerating ? " busy" : ""}`} />
          <span className="header-name">Agent</span>
        </div>
        {messages.length > 0 && (
          <button className="clear-btn" onClick={() => setMessages([])}>
            Clear
          </button>
        )}
      </header>

      <main className="messages">
        {isEmpty ? (
          <div className="empty">
            <div>
              <div className="empty-title">How can I help?</div>
            </div>
            <p className="empty-sub">Ask anything or pick a suggestion</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="suggestion" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => <MessageBubble key={m.id} message={m} />)}
            {showTyping && <TypingIndicator />}
          </>
        )}
        <div ref={bottomRef} />
      </main>

      <footer className="input-area">
        <div className="input-row">
          <textarea
            ref={textareaRef}
            className="input-box"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Message…"
            disabled={isGenerating}
            rows={1}
          />
          {isGenerating ? (
            <button className="icon-btn stop" onClick={abort} title="Stop">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          ) : (
            <button className="icon-btn" onClick={() => send()} disabled={!input.trim()} title="Send">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22,2 15,22 11,13 2,9" />
              </svg>
            </button>
          )}
        </div>
        <p className="input-hint">Enter to send · Shift+Enter for newline</p>
      </footer>
    </div>
  );
}