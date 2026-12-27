import { useEffect, useRef, useState } from "react";
import { sendChatMessages } from "../services/chatService.js";

const STORAGE_KEY = "ai-assistant-conversations";

function readConversations() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not load saved conversations.", error);
    return [];
  }
}

export function useChat() {
  const [conversations, setConversations] = useState(readConversations);
  const [activeConversationId, setActiveConversationId] = useState(
    () => conversations[0]?.id || null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef(null);
  const messages =
    conversations.find((conversation) => conversation.id === activeConversationId)?.messages || [];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch (storageError) {
      console.error("Could not save conversations.", storageError);
      setError("Your browser could not save this conversation.");
    }
  }, [conversations]);

  const cancelGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const newChat = () => {
    cancelGeneration();
    setActiveConversationId(null);
    setError("");
  };

  const selectConversation = (id) => {
    cancelGeneration();
    setActiveConversationId(id);
    setError("");
  };

  const clearConversation = () => {
    cancelGeneration();
    setConversations((current) =>
      current.filter((conversation) => conversation.id !== activeConversationId)
    );
    setActiveConversationId(null);
    setError("");
  };

  const deleteConversation = (id) => {
    const isActive = id === activeConversationId;
    if (isActive) {
      cancelGeneration();
      setError("");
      setActiveConversationId(
        conversations.find((conversation) => conversation.id !== id)?.id || null
      );
    }
    setConversations((current) =>
      current.filter((conversation) => conversation.id !== id)
    );
  };

  const streamReply = async (history, conversationId, model, replaceAssistant = false) => {
    const assistantMessage = {
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
    };
    setConversations((current) =>
      current.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;
        const nextMessages = replaceAssistant
          ? [...conversation.messages.slice(0, -1), assistantMessage]
          : [...conversation.messages, assistantMessage];
        return { ...conversation, messages: nextMessages };
      })
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError("");
    let reply = "";

    try {
      await sendChatMessages(
        history,
        model,
        (chunk) => {
          reply += chunk;
          setConversations((current) =>
            current.map((conversation) => {
              if (conversation.id !== conversationId) return conversation;
              const nextMessages = [...conversation.messages];
              nextMessages[nextMessages.length - 1] = {
                ...nextMessages[nextMessages.length - 1],
                content: reply,
              };
              return { ...conversation, messages: nextMessages };
            })
          );
        },
        controller.signal
      );
    } catch (streamError) {
      if (streamError.name !== "AbortError") {
        setError(streamError.message || "Unable to get a response from the AI.");
        if (!reply) {
          setConversations((current) =>
            current.map((conversation) =>
              conversation.id === conversationId
                ? {
                    ...conversation,
                    messages: conversation.messages.filter(
                      (message) => message !== assistantMessage
                    ),
                  }
                : conversation
            )
          );
        }
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  const sendMessage = (text, model, image) => {
    const content = text.trim() || (image ? "Describe this image." : "");
    if ((!content && !image) || loading) return;

    const userMessage = {
      role: "user",
      content,
      ...(image ? { images: [image.dataUrl], imageName: image.name } : {}),
      timestamp: new Date().toISOString(),
    };
    const conversationId = activeConversationId || crypto.randomUUID();
    const currentConversation = conversations.find(
      (conversation) => conversation.id === activeConversationId
    );
    const history = [...messages, userMessage];

    if (currentConversation) {
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, messages: history, updatedAt: Date.now() }
            : conversation
        )
      );
    } else {
      setConversations((current) => [
        {
          id: conversationId,
          title: content.slice(0, 48),
          messages: history,
          updatedAt: Date.now(),
        },
        ...current,
      ]);
      setActiveConversationId(conversationId);
    }

    streamReply(history, conversationId, model);
  };

  const regenerate = (model) => {
    if (loading || messages.length < 2 || messages[messages.length - 1].role !== "assistant") {
      return;
    }
    streamReply(messages.slice(0, -1), activeConversationId, model, true);
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  return {
    conversations,
    messages,
    activeConversationId,
    loading,
    error,
    setError,
    sendMessage,
    newChat,
    selectConversation,
    clearConversation,
    deleteConversation,
    stopGeneration,
    regenerate,
  };
}
