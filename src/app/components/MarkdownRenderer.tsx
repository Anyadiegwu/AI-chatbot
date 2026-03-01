// "use client";

// import React, { useState } from "react";
// import ReactMarkdown from "react-markdown";
// import remarkMath from "remark-math";
// import rehypeKatex from "rehype-katex";
// import remarkGfm from "remark-gfm";
// import "katex/dist/katex.min.css";

// interface Props {
//   content: string;
//   isStreaming?: boolean;
// }

// function normalizeMath(text: string): string {
//   let result = text.replace(
//     /^\s*\[\s*\n?([\s\S]*?)\n?\s*\]\s*$/gm,
//     (_m, inner) => `$$\n${inner.trim()}\n$$`
//   );
//   result = result.replace(
//     /\[\s+([^\[\]\n]+?)\s+\]/g,
//     (_m, inner) => `$$${inner.trim()}$$`
//   );
//   result = result.replace(/\\\(/g, "$").replace(/\\\)/g, "$");
//   result = result.replace(/\\\[/g, "$$").replace(/\\\]/g, "$$");
//   return result;
// }

// /** Extracts plain text from React children (handles nested elements) */
// function extractText(children: React.ReactNode): string {
//   if (typeof children === "string") return children;
//   if (Array.isArray(children)) return children.map(extractText).join("");
//   if (React.isValidElement(children)) {
//     return extractText((children.props as { children?: React.ReactNode }).children);
//   }
//   return "";
// }

// function CodeBlock({ children }: { children: React.ReactNode }) {
//   const [copied, setCopied] = useState(false);

//   const handleCopy = async () => {
//     const text = extractText(children);
//     try {
//       await navigator.clipboard.writeText(text);
//     } catch {
//       const ta = document.createElement("textarea");
//       ta.value = text;
//       document.body.appendChild(ta);
//       ta.select();
//       document.execCommand("copy");
//       document.body.removeChild(ta);
//     }
//     setCopied(true);
//     setTimeout(() => setCopied(false), 2000);
//   };

//   return (
//     <div className="code-block">
//       <div className="code-header">
//         <span className="code-lang">code</span>
//         <button
//           className={`code-copy${copied ? " done" : ""}`}
//           onClick={handleCopy}
//           title={copied ? "Copied!" : "Copy code"}
//         >
//           {copied ? (
//             // Checkmark icon
//             <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
//               stroke="currentColor" strokeWidth="2.5"
//               strokeLinecap="round" strokeLinejoin="round">
//               <polyline points="20 6 9 17 4 12" />
//             </svg>
//           ) : (
//             // Copy icon
//             <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
//               stroke="currentColor" strokeWidth="2"
//               strokeLinecap="round" strokeLinejoin="round">
//               <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
//               <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
//             </svg>
//           )}
//         </button>
//       </div>
//       <pre>{children}</pre>
//     </div>
//   );
// }

// export default function MarkdownRenderer({ content, isStreaming }: Props) {
//   const normalized = normalizeMath(content);

//   return (
//     <div className="prose">
//       <ReactMarkdown
//         remarkPlugins={[remarkGfm, remarkMath]}
//         rehypePlugins={[rehypeKatex]}
//         components={{
//           a: ({ href, children }) => (
//             <a href={href} target="_blank" rel="noopener noreferrer">
//               {children}
//             </a>
//           ),
//           pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
//         }}
//       >
//         {normalized}
//       </ReactMarkdown>
//       {isStreaming && <span className="cursor" aria-hidden="true" />}
//     </div>
//   );
// }
"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import "katex/dist/katex.min.css";

interface Props {
  content: string;
  isStreaming?: boolean;
}

function normalizeMath(text: string): string {
  let result = text.replace(
    /^\s*\[\s*\n?([\s\S]*?)\n?\s*\]\s*$/gm,
    (_m, inner) => `$$\n${inner.trim()}\n$$`
  );
  result = result.replace(
    /\[\s+([^\[\]\n]+?)\s+\]/g,
    (_m, inner) => `$$${inner.trim()}$$`
  );
  result = result.replace(/\\\(/g, "$").replace(/\\\)/g, "$");
  result = result.replace(/\\\[/g, "$$").replace(/\\\]/g, "$$");
  return result;
}

/** Extracts plain text from React children (handles nested elements) */
function extractText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(extractText).join("");
  if (React.isValidElement(children)) {
    return extractText((children.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = extractText(children);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block">
      <div className="code-header">
        <span className="code-lang">code</span>
        <button
          className={`code-copy${copied ? " done" : ""}`}
          onClick={handleCopy}
          title={copied ? "Copied!" : "Copy code"}
        >
          {copied ? (
            // Checkmark icon
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            // Copy icon
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

export default function MarkdownRenderer({ content, isStreaming }: Props) {
  const normalized = normalizeMath(content);

  return (
    <div className="prose">
      {!normalized && isStreaming ? (
        // Empty content while streaming — show only the cursor
        <span className="cursor" aria-hidden="true" />
      ) : (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
        }}
      >
        {normalized}
      </ReactMarkdown>
      )}
      {normalized && isStreaming && <span className="cursor" aria-hidden="true" />}
    </div>
  );
}