import { lazy, Suspense, useState } from "react";
import Icon from "./Icon.jsx";

const MarkdownResponse = lazy(() => import("./MarkdownResponse.jsx"));

export default function ChatMessage({ message, onRegenerate, isLastAssistant, loading }) {
  const isUser = message.role === "user";
  const [copyStatus, setCopyStatus] = useState("");

  const copyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyStatus("Copied");
      window.setTimeout(() => setCopyStatus(""), 1500);
    } catch (error) {
      console.error("Could not copy response.", error);
      setCopyStatus("Copy failed");
      window.setTimeout(() => setCopyStatus(""), 2500);
    }
  };

  return (
    <article className={`message-row ${isUser ? "message-row-user" : ""}`}>
      {!isUser && <div className="assistant-avatar"><Icon name="sparkle" size={16} /></div>}
      <div className={`message-content ${isUser ? "user-content" : "assistant-content"}`}>
        <div className="message-meta">
          <span>{isUser ? "You" : "AI Assistant"}</span>
          {message.timestamp && <time dateTime={message.timestamp}>{new Date(message.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>}
        </div>
        {isUser && message.images?.[0] && (
          <img className="message-image" src={message.images[0]} alt={message.imageName || "Attached image"} />
        )}
        <div className="markdown-body">
          {message.content ? (
            <Suspense fallback={<p>{message.content}</p>}>
              <MarkdownResponse content={message.content} />
            </Suspense>
          ) : (
            <div className="response-loading" role="status" aria-label="Generating response">
              <span className="streaming-cursor" />
              <div className="thinking-skeleton" aria-hidden="true"><i /><i /><i /></div>
            </div>
          )}
        </div>
        {!isUser && message.content && (
          <div className="message-actions">
            <button onClick={copyResponse} aria-label="Copy response" title={copyStatus === "Copy failed" ? "Clipboard access was denied" : undefined}>
              <Icon name="copy" size={14} />{copyStatus || "Copy"}
            </button>
            {isLastAssistant && (
              <button onClick={onRegenerate} disabled={loading} aria-label="Regenerate response">
                <Icon name="refresh" size={14} />Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
