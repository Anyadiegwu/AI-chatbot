# AI Agent Chat

A production-quality streaming AI chatbot interface built with **Next.js 15** and the **App Router**, connecting to a LangChain Agent backend via Server-Sent Events (SSE). Designed with modern AI UX best practices — real-time streaming, typewriter animation, markdown + math rendering, and graceful error handling.

---

## Features

### Core
- **Streaming responses** via SSE (`/agent/stream`) with automatic fallback to `/agent/invoke`
- **Typewriter animation** — token queue drains at 12 characters per 16ms frame, decoupled from API delivery speed to prevent backlog
- **Conversational context** — full chat history maintained on the frontend and sent with each request
- **Auto-scroll** — smoothly follows the latest message as it streams in
- **Input auto-resize** — textarea grows with content, capped at 160px

### AI UX
- **Typing indicator** — animated 3-dot bounce shown before the first token arrives
- **Streaming cursor** — blinking caret displayed inline while response is generating
- **Disable during generation** — input and send button locked while agent is responding
- **Abort generation** — stop button cancels both the HTTP stream and the animation queue instantly
- **Error states** — agent errors displayed inline in a distinct error bubble style
- **Live status indicator** — header dot pulses grey while generating, green when idle

### Content Rendering
- **Markdown rendering** — full GFM support via `react-markdown` + `remark-gfm` (headings, bold, italic, blockquotes, tables, lists)
- **Math rendering** — LaTeX equations via `remark-math` + `rehype-katex` with automatic delimiter normalization (`[ ]` → `$$ $$`)
- **Code block formatting** — fenced code blocks styled with `Geist Mono`, header bar, and copy button
- **Copy to clipboard** — icon button on both code blocks and agent messages, with checkmark confirmation and `execCommand` fallback for older browsers
- **Links** — open in new tab with `rel="noopener noreferrer"`

### Developer Experience
- Environment variable driven API URL (`NEXT_PUBLIC_AGENT_URL`)
- TypeScript throughout with strict `unknown`-safe type patterns (no `any`)
- Clean component architecture — `ChatClient` → `MessageBubble` → `MarkdownRenderer`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Custom CSS + Tailwind (utility base) |
| Fonts | Geist + Geist Mono (Google Fonts) |
| Markdown | `react-markdown`, `remark-gfm` |
| Math | `remark-math`, `rehype-katex`, `katex` |
| IDs | `uuid` |

---

## Project Structure

```
src/
└── app/
    ├── ChatClient.tsx          # Main chat orchestrator — state, streaming, typewriter queue
    ├── agent.ts                # API layer — streamAgent() SSE generator + invokeAgent() fallback
    ├── types.ts                # Shared TypeScript interfaces (Message, ChatHistory)
    ├── page.tsx                # Next.js page entry point
    ├── layout.tsx              # Root layout with metadata and global CSS
    ├── globals.css             # All styles — layout, bubbles, markdown, animations
    └── components/
        ├── MessageBubble.tsx   # Individual message — bubble, copy button, timestamp
        ├── MarkdownRenderer.tsx # Markdown + math + code block rendering
        └── TypingIndicator.tsx  # Animated 3-dot loading state
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env-example .env.local
```

### Environment Variables

Open `.env.local` and configure:

```env
NEXT_PUBLIC_AGENT_URL=https://ai4d.wiremockapi.cloud
```

> **Note:** Set this to the **base domain only** — the paths `/agent/stream` and `/agent/invoke` are appended automatically by the API layer.

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

---

## Architecture Deep Dive

### Streaming Pipeline

The app uses a **decoupled producer/consumer queue** to implement the typewriter effect without backlog:

```
SSE Stream → for await loop → charQueueRef[] → setInterval(16ms) → React state → UI
  (fast)        (producer)       (buffer)          (consumer)
```

1. `streamAgent()` is an async generator that reads the SSE stream and yields token strings
2. The `send()` function pushes each character of each token into `charQueueRef` — a plain array (no React re-renders here)
3. A `setInterval` running at 16ms (~60fps) drains 12 characters per tick from the queue into React state
4. When the API finishes, `apiDoneRef` is set to `true` — the interval detects an empty queue + done signal, clears itself, and calls `onDone()`
5. Aborting calls `stopDrain()` which clears the interval and empties the queue immediately

This means the API can deliver tokens as fast as it wants — the animation always plays at a consistent, readable speed.

### Fallback Strategy

If `streamAgent()` fails or returns empty (e.g. network issue, API returns non-streaming format), the app automatically falls back to `invokeAgent()` which hits `/agent/invoke` and runs the full response through the same typewriter queue.

### Math Normalization

The API returns LaTeX in non-standard `[ formula ]` square-bracket format. A `normalizeMath()` preprocessor runs before `react-markdown` and converts:

| API format | Converted to | Rendered as |
|---|---|---|
| `[ Q = XW_Q ]` | `$$ Q = XW_Q $$` | Block math |
| `\( x \)` | `$ x $` | Inline math |
| `\[ x \]` | `$$ x $$` | Block math |

---

## API Reference

### `streamAgent(payload, signal?)`

Connects to `STREAM_URL/agent/stream` via SSE and yields string tokens as they arrive.

```typescript
const payload = {
  messages: [
    { role: "user", content: "Hello" },
    { role: "assistant", content: "Hi there!" },
    { role: "user", content: "What is attention?" }
  ]
};

for await (const token of streamAgent(payload, abortController.signal)) {
  console.log(token); // incremental text chunks
}
```

**Token extraction order:**
1. `delta.content` (Anthropic-style)
2. `delta.text`
3. `choices[0].delta.content` (OpenAI-style)
4. `content` / `text` / `output` / `token` (flat fields)

### `invokeAgent(payload, signal?)`

Sends a single POST to `BASE_URL/agent/invoke` and returns the full response string.

```typescript
const result = await invokeAgent({
  input: "What is economics?",
  chat_history: [{ human: "Hello", ai: "Hi!" }]
});
```

---

## Bonus Features Checklist

| Feature | Status | Implementation |
|---|---|---|
| Response streaming | ✅ | SSE via `streamAgent()` async generator |
| Streaming animation | ✅ | Queue-drain typewriter at 12 chars/16ms |
| Markdown rendering | ✅ | `react-markdown` + `remark-gfm` |
| Math rendering | ✅ | `remark-math` + `rehype-katex` + normalization |
| Code block formatting | ✅ | Custom `CodeBlock` component with header |
| Copy to clipboard | ✅ | Icon button on messages + code blocks |
| Abort generation | ✅ | `AbortController` + `stopDrain()` |

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_AGENT_URL` | ✅ | Base URL of the LangChain agent API |

See `.env-example` for a template.

---

## License

MIT