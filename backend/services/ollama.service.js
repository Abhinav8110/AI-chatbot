import { ollamaConfig } from "../config/ollama.config.js";

export const generateChatResponse = async (messages) => {
  const response = await fetch(`${ollamaConfig.baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: ollamaConfig.model,
      messages,
      stream: false,
    }),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Ollama error (${response.status}): ${details}`);
  }

  const data = await response.json();
  const reply = data.message?.content;

  if (!reply) {
    throw new Error("The model returned an empty response.");
  }

  return reply;
};
