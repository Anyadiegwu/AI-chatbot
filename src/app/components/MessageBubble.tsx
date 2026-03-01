// "use client";

// import React, { useState, useCallback } from "react";
// import { Message } from "../types";
// import MarkdownRenderer from "./MarkdownRenderer";

// export default function MessageBubble({ message }: { message: Message }) {
//   const [copied, setCopied] = useState(false);
//   const isUser = message.role === "user";

//   const copy = useCallback(async () => {
//     try { await navigator.clipboard.writeText(message.content); }
//     catch {
//       const ta = document.createElement("textarea");
//       ta.value = message.content;
//       document.body.appendChild(ta);
//       ta.select();
//       document.execCommand("copy");
//       document.body.removeChild(ta);
//     }
//     setCopied(true);
//     setTimeout(() => setCopied(false), 2000);
//   }, [message.content]);

//   const time = message.timestamp.toLocaleTimeString([], {
//     hour: "2-digit",
//     minute: "2-digit",
//   });

//   return (
//     <div className={`msg ${isUser ? "user" : "agent"}`}>
//       <div className={`bubble ${isUser ? "user" : message.isError ? "error" : "agent"}`}>
//         {isUser ? (
//           <span style={{ whiteSpace: "pre-wrap" }}>{message.content}</span>
//         ) : (
//           <MarkdownRenderer content={message.content} isStreaming={message.isStreaming} />
//         )}
//         {message.isStreaming && !message.content && (
//           <div style={{ padding: "2px 0" }}>
//             <span className="cursor" />
//           </div>
//         )}
//       </div>
//       <div className="msg-actions">
//         <span className="msg-time">{time}</span>
//         {!message.isStreaming && !message.isError && (
//           <button className={`action-btn${copied ? " done" : ""}`} onClick={copy} title={copied ? "Copied!" : "Copy"}>
//             {copied ? (
//               <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
//                 stroke="currentColor" strokeWidth="2.5"
//                 strokeLinecap="round" strokeLinejoin="round">
//                 <polyline points="20 6 9 17 4 12" />
//               </svg>
//             ) : (
//               <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
//                 stroke="currentColor" strokeWidth="2"
//                 strokeLinecap="round" strokeLinejoin="round">
//                 <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
//                 <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
//               </svg>
//             )}
//           </button>
//         )}
//       </div>
//     </div>
//   );
// }

"use client";

import React, { useState, useCallback } from "react";
import { Message } from "../types";
import MarkdownRenderer from "./MarkdownRenderer";

export default function MessageBubble({ message }: { message: Message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const copy = useCallback(async () => {
    try { await navigator.clipboard.writeText(message.content); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = message.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  const time = message.timestamp.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={`msg ${isUser ? "user" : "agent"}`}>
      <div className={`bubble ${isUser ? "user" : message.isError ? "error" : "agent"}`}>
        {isUser ? (
          <span style={{ whiteSpace: "pre-wrap" }}>{message.content}</span>
        ) : (
          <MarkdownRenderer content={message.content} isStreaming={message.isStreaming} />
        )}

      </div>
      <div className="msg-actions">
        <span className="msg-time">{time}</span>
        {!message.isStreaming && !message.isError && (
          <button className={`action-btn${copied ? " done" : ""}`} onClick={copy} title={copied ? "Copied!" : "Copy"}>
            {copied ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}