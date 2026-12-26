const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function sendChatMessages(messages) {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to get a response from the AI.");
  }

  return data.reply;
}
