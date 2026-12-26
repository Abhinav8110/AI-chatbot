import ChatMessage from "./ChatMessage.jsx";
import Loader from "./Loader.jsx";

export default function ChatWindow({ messages, loading, bottomRef }) {
  return (
    <section className="chat-window" aria-live="polite">
      {messages.length === 0 ? (
        <div className="welcome">
          <div className="welcome-icon">✦</div>
          <h2>What can I help you with?</h2>
          <p>Ask a question and Qwen will generate a response locally.</p>
        </div>
      ) : (
        messages.map((message, index) => (
          <ChatMessage key={`${message.role}-${index}`} message={message} />
        ))
      )}
      {loading && <Loader />}
      <div ref={bottomRef} />
    </section>
  );
}
