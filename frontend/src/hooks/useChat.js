import { useRef, useState } from "react";
import { sendChatMessages } from "../services/chatService.js";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef(null);

  const sendMessage = async (text) => {
    const content = text.trim();
    if (!content || loading) return;

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setLoading(true);
    setError("");

    const controller = new AbortController();
    abortRef.current = controller;
    let assistantReply = "";

    try {
      await sendChatMessages(
        nextMessages,
        (chunk) => {
          assistantReply += chunk;
          setMessages([
            ...nextMessages,
            { role: "assistant", content: assistantReply },
          ]);
        },
        controller.signal
      );
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to get a response from the AI.");
        if (!assistantReply) {
          setMessages(nextMessages);
        }
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setError("");
    setLoading(false);
  };

  return { messages, loading, error, sendMessage, clearChat };
}
