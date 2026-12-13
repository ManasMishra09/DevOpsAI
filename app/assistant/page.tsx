
"use client";

import { useEffect, useRef, useState, FormEvent } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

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
        "http://localhost:5000/api/assistant/chat",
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

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: result.data.reply,
      };

      setMessages((previous) => [...previous, assistantMessage]);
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
  };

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
              DevOps concepts. I'm here to help you build better software.
            </p>

            <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
              {[
                "Explain REST APIs with a JavaScript example",
                "Help me debug a Node.js application",
                "Explain Docker and containerization",
                "How does a CI/CD pipeline work?",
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
                  className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                    message.role === "user"
                      ? "bg-violet-600 text-white"
                      : "border border-white/10 bg-white/[0.04] text-gray-200"
                  }`}
                >
                  <p className="mb-1 text-xs font-medium opacity-60">
                    {message.role === "user" ? "You" : "DevOpsAI"}
                  </p>

                  <div className="whitespace-pre-wrap break-words text-sm leading-7">
                    {message.content}
                  </div>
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
