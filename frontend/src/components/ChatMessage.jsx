export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <article className={`message ${isUser ? "message-user" : "message-assistant"}`}>
      <div className="message-label">{isUser ? "You" : "Qwen"}</div>
      <p>{message.content}</p>
    </article>
  );
}
