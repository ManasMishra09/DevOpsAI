
"use client";

import { useEffect, useRef, useState, FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import API_BASE_URL from "@/lib/api";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const copyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(id);
      window.setTimeout(() => setCopiedCode(""), 2000);
    } catch {
      setError("Unable to copy code. Please try selecting it manually.");
    }
  };

  const sendMessage = async (e?: FormEvent) => {
    e?.preventDefault();

    const trimmedInput = input.trim();

    if (!trimmedInput || loading) return;

    const userMessage: ChatMessage = {
      role: "user",
      content: trimmedInput,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/assistant/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: updatedMessages,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to generate an AI response."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: result.data.reply,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;

    setMessages([]);
    setInput("");
    setError("");
    setCopiedCode("");
  };

  const renderMarkdown = (content: string, messageIndex: number) => (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        h1: ({ children }) => (
          <h1 className="mb-3 mt-5 text-xl font-bold text-white">
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2 className="mb-2 mt-5 text-lg font-semibold text-white">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="mb-2 mt-4 text-base font-semibold text-white">
            {children}
          </h3>
        ),
        p: ({ children }) => (
          <p className="mb-3 leading-7 text-gray-200 last:mb-0">
            {children}
          </p>
        ),
        ul: ({ children }) => (
          <ul className="mb-3 ml-5 list-disc space-y-1 text-gray-200">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="mb-3 ml-5 list-decimal space-y-1 text-gray-200">
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="pl-1">{children}</li>,
        blockquote: ({ children }) => (
          <blockquote className="my-3 border-l-4 border-violet-500 pl-4 text-gray-400">
            {children}
          </blockquote>
        ),
        table: ({ children }) => (
          <div className="my-4 overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full border-collapse text-left text-sm">
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => (
          <th className="border-b border-white/10 bg-white/5 px-3 py-2 font-semibold text-white">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-b border-white/10 px-3 py-2 text-gray-300">
            {children}
          </td>
        ),
        a: ({ children, href }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-violet-400 underline hover:text-violet-300"
          >
            {children}
          </a>
        ),
        code: ({ children, className }) => {
          const isBlock = Boolean(className?.includes("language-"));

          if (!isBlock) {
            return (
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-violet-300">
                {children}
              </code>
            );
          }

          return (
            <code className={className}>
              {children}
            </code>
          );
        },
        pre: ({ children }) => {
          const codeElement = children as React.ReactElement<{
            children?: React.ReactNode;
          }>;

          const code = String(codeElement?.props?.children ?? "")
            .replace(/\n$/, "");

          const codeId = `${messageIndex}-${code.slice(0, 30)}`;

          return (
            <div className="my-4 overflow-hidden rounded-xl border border-white/10 bg-[#080d18]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <span className="text-xs text-gray-400">
                  Code
                </span>

                <button
                  onClick={() => copyCode(code, codeId)}
                  className="rounded-md border border-white/10 px-3 py-1 text-xs text-gray-300 transition hover:bg-white/10"
                >
                  {copiedCode === codeId ? "Copied!" : "Copy code"}
                </button>
              </div>

              <pre className="overflow-x-auto p-4 text-sm leading-6">
                {children}
              </pre>
            </div>
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );

  return (
    <div className="flex h-[calc(100vh-2rem)] min-h-[600px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1120]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-xl">
            ✨
          </div>

          <div>
            <h1 className="text-lg font-semibold text-white">
              DevOpsAI Assistant
            </h1>
            <p className="text-xs text-gray-400">
              Powered by Gemini · Your AI developer companion
            </p>
          </div>
        </div>

        <button
          onClick={clearChat}
          disabled={loading || messages.length === 0}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          + New Chat
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-3xl">
              ✨
            </div>

            <h2 className="mb-2 text-2xl font-semibold text-white">
              How can I help you today?
            </h2>

            <p className="mb-8 max-w-md text-sm text-gray-400">
              Ask questions, debug code, understand errors, or explore
              DevOps concepts. I&apos;m here to help you build better software.
            </p>

            <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
              {[
"Explain REST APIs with a JavaScript example",
  "Help me debug a Node.js application",
  "Explain Docker and containerization",
  "How does a CI/CD pipeline work?",
  "Investigate all currently running DevOpsAI Kubernetes Pods and report their health.",
  "Check DevOpsAI Kubernetes Pods for failures, repeated restarts, and unhealthy containers. Investigate any problems you find.",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left text-sm text-gray-300 transition hover:border-violet-500/40 hover:bg-violet-500/5"
                >
                  {suggestion}
                  <span className="ml-2 text-violet-400">↗</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-4xl flex-col gap-6">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-lg">
                    ✨
                  </div>
                )}

                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[85%] ${
                    message.role === "user"
                      ? "bg-violet-600 text-white"
                      : "border border-white/10 bg-white/[0.04] text-gray-200"
                  }`}
                >
                  <p className="mb-2 text-xs font-medium opacity-60">
                    {message.role === "user" ? "You" : "DevOpsAI"}
                  </p>

                  {message.role === "assistant" ? (
                    renderMarkdown(message.content, index)
                  ) : (
                    <div className="whitespace-pre-wrap break-words text-sm leading-7">
                      {message.content}
                    </div>
                  )}
                </div>

                {message.role === "user" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-sm text-blue-300">
                    U
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15">
                  ✨
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gray-400">
                  Gemini is thinking...
                  <span className="ml-2 inline-block animate-pulse">
                    ● ● ●
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-4 mb-3 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300 sm:mx-8">
          {error}
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-white/10 bg-[#0b1120] px-4 py-4 sm:px-8">
        <form
          onSubmit={sendMessage}
          className="mx-auto flex max-w-4xl items-end gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2 focus-within:border-violet-500/50"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask DevOpsAI anything..."
            rows={1}
            disabled={loading}
            className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-gray-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "..." : "Send ↑"}
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-gray-500">
          DevOpsAI can make mistakes. Verify important technical information.
          {" "}Press Enter to send · Shift + Enter for a new line.
        </p>
      </div>
    </div>
  );
}
