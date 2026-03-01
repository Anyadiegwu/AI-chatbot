import { ChatHistory } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_AGENT_URL ?? "";

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface InvokePayload {
  input: string;
  chat_history: ChatHistory[];
}

export interface StreamPayload {
  messages: Message[];
}

function dig(obj: unknown, ...keys: string[]): unknown {
  let cur = obj;
  for (const k of keys) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

export async function invokeAgent(
  payload: InvokePayload,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch(`${BASE_URL}/agent/invoke`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Unknown error");
    throw new Error(`Agent error ${res.status}: ${text}`);
  }

  const data = await res.json() as Record<string, unknown>;
  return str(data["output"]) ?? str(data["result"]) ?? str(data["text"]) ?? JSON.stringify(data);
}

const STREAM_URL = "https://ai4d.wiremockapi.cloud/agent/stream";

export async function* streamAgent(
  payload: StreamPayload,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const res = await fetch(STREAM_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(payload, null, 2),
    signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Unknown error");
    throw new Error(`Agent error ${res.status}: ${text}`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) continue;

      const raw = trimmed.slice(5).trim();
      if (raw === "" || raw === "[DONE]") return;

      try {
        const chunk: unknown = JSON.parse(raw);
        const token =
          str(dig(chunk, "delta", "content")) ??
          str(dig(chunk, "delta", "text")) ??
          null;

        if (token) yield token;
      } catch {
      }
    }
  }
}