const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function sendChatMessages(messages, model, onChunk, signal) {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, model }),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to get a response from the AI.");
  }

  if (!response.body) {
    throw new Error("The server returned an empty response stream.");
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/event-stream")) {
    throw new Error("The server did not return a valid AI response stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let receivedContent = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      buffer = buffer.replace(/\r\n/g, "\n");

      let separatorIndex = buffer.indexOf("\n\n");
      while (separatorIndex !== -1) {
        const event = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);

        const eventLines = event
          .split("\n")
          .filter((line) => line.startsWith("event:"))
          .map((line) => line.slice(6).trim());
        const isErrorEvent = eventLines.includes("error");

        const dataLines = event
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart());

        if (dataLines.length === 0) {
          separatorIndex = buffer.indexOf("\n\n");
          continue;
        }

        const data = dataLines.join("\n");
        if (data === "[DONE]") {
          if (!receivedContent) {
            throw new Error("The model returned an empty response.");
          }
          return;
        }

        let payload;
        try {
          payload = JSON.parse(data);
        } catch {
          throw new Error("The server returned invalid stream data.");
        }

        if (isErrorEvent) {
          throw new Error(payload.message || "The AI response stream failed.");
        }
        if (payload.error) {
          throw new Error(payload.error);
        }
        if (typeof payload.content === "string" && payload.content) {
          receivedContent = true;
          onChunk(payload.content);
        }

        separatorIndex = buffer.indexOf("\n\n");
      }

      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }

  if (!receivedContent) {
    throw new Error("The model returned an empty response.");
  }
}
