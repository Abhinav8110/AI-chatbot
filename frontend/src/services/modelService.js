const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function getAvailableModels() {
  const response = await fetch(`${API_BASE_URL}/api/models`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success || !Array.isArray(data.models)) {
    throw new Error(data.message || "Could not load Ollama models.");
  }
  return data.models;
}
