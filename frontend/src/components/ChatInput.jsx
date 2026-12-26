import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";

export default function ChatInput({ onSend, onStop, loading }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [value]);

  const submit = (event) => {
    event.preventDefault();
    if (!value.trim() || loading) return;
    onSend(value);
    setValue("");
  };

  return (
    <form className="chat-form" onSubmit={submit}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }
        }}
        placeholder="Message AI Assistant..."
        rows={1}
        maxLength={10000}
        aria-label="Message"
      />
      <div className="composer-toolbar">
        <span className="composer-hint">Enter to send <span>·</span> Shift + Enter for a new line</span>
        {loading ? (
          <button type="button" className="send-button stop-button" onClick={onStop} aria-label="Stop generation">
            <Icon name="stop" size={16} />
          </button>
        ) : (
          <button type="submit" className="send-button" disabled={!value.trim()} aria-label="Send message">
            <Icon name="send" size={16} />
          </button>
        )}
      </div>
    </form>
  );
}
