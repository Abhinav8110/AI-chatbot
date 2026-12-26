import { useState } from "react";

export default function ChatInput({ onSend, loading }) {
  const [value, setValue] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (!value.trim() || loading) return;
    onSend(value);
    setValue("");
  };

  return (
    <form className="chat-form" onSubmit={submit}>
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }
        }}
        placeholder="Message Qwen..."
        rows={1}
        maxLength={10000}
        disabled={loading}
        aria-label="Message"
      />
      <button type="submit" disabled={loading || !value.trim()}>
        {loading ? "Thinking…" : "Send"}
      </button>
    </form>
  );
}
