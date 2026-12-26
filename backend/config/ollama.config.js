export const ollamaConfig = {
  baseUrl: process.env.OLLAMA_URL || "http://localhost:11434",
  model: process.env.MODEL || "qwen2.5:3b",
};
