import ChatMessage from "./ChatMessage.jsx";
import Icon from "./Icon.jsx";

const prompts = [
  { title: "Explain JavaScript closures", detail: "With a simple example", icon: "{" },
  { title: "Generate a React component", detail: "Build a reusable UI", icon: "◫" },
  { title: "Explain Generative AI", detail: "Break down the basics", icon: "✳" },
  { title: "Help me debug my Node.js code", detail: "Find the issue together", icon: "⌘" },
];

export default function ChatWindow({
  messages,
  loading,
  bottomRef,
  onPrompt,
  onRegenerate,
  model,
}) {
  return (
    <section className="chat-window" aria-live="polite">
      {messages.length === 0 ? (
        <div className="welcome">
          <div className="welcome-mark"><Icon name="sparkle" size={26} /></div>
          <div className="eyebrow">YOUR LOCAL AI COMPANION</div>
          <h1>What can I help you with?</h1>
          <p>Ask anything, explore an idea, or bring a problem to solve.</p>
          <div className="prompt-grid">
            {prompts.map((prompt) => (
              <button key={prompt.title} className="prompt-card" onClick={() => onPrompt(prompt.title)}>
                <span className="prompt-icon">{prompt.icon}</span>
                <span><strong>{prompt.title}</strong><small>{prompt.detail}</small></span>
                <span className="prompt-arrow">↗</span>
              </button>
            ))}
          </div>
          <div className="welcome-model"><span /> Running locally with <strong>{model || "Ollama"}</strong></div>
        </div>
      ) : (
        <div className="message-list">
          {messages.map((message, index) => (
            <ChatMessage
              key={`${message.role}-${message.timestamp || index}`}
              message={message}
              isLastAssistant={message.role === "assistant" && index === messages.length - 1}
              onRegenerate={onRegenerate}
              loading={loading}
            />
          ))}
          {loading && messages[messages.length - 1]?.role === "user" && (
            <div className="thinking-row">
              <div className="assistant-avatar"><Icon name="sparkle" size={16} /></div>
              <div className="thinking-body">
                <div className="thinking-dots" role="status"><i /><i /><i /><span>Thinking</span></div>
                <div className="thinking-skeleton" aria-hidden="true"><i /><i /><i /></div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </section>
  );
}
