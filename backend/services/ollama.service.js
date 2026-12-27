import { ollamaConfig } from "../config/ollama.config.js";

export const resolveVisionModel = async (model = ollamaConfig.model) => {
  const supportsVision = async (candidate) => {
    const response = await fetch(`${ollamaConfig.baseUrl}/api/show`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: candidate }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) return false;
    const details = await response.json();
    const capabilities = Array.isArray(details.capabilities) ? details.capabilities : [];
    return capabilities.includes("vision");
  };

  if (await supportsVision(model)) return model;

  let modelsResponse;
  try {
    modelsResponse = await fetch(`${ollamaConfig.baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw Object.assign(new Error("Could not verify available Ollama models."), {
      statusCode: error.name === "TimeoutError" ? 504 : 502,
    });
  }

  if (!modelsResponse.ok) {
    throw Object.assign(new Error("Could not retrieve available Ollama models."), {
      statusCode: 502,
    });
  }

  const data = await modelsResponse.json();
  const candidates = Array.isArray(data.models)
    ? data.models.map((candidate) => candidate.name).filter(Boolean)
    : [];

  for (const candidate of candidates) {
    if (await supportsVision(candidate)) return candidate;
  }

  throw Object.assign(
    new Error('No Ollama vision model is installed. Run "ollama pull llava".'),
    { statusCode: 400 }
  );
};

export const createChatStream = async (messages, signal, model = ollamaConfig.model) => {
  let response;

  try {
    response = await fetch(`${ollamaConfig.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
      signal: AbortSignal.any([
        AbortSignal.timeout(120000),
        signal,
      ].filter(Boolean)),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw Object.assign(new Error("Ollama took too long to respond."), {
        statusCode: 504,
      });
    }

    if (error.name === "AbortError") {
      throw Object.assign(new Error("The Ollama request was cancelled."), {
        statusCode: 499,
      });
    }

    throw Object.assign(new Error("Could not connect to Ollama."), {
      statusCode: 502,
    });
  }

  if (!response.ok) {
    const details = await response.text();
    let upstreamMessage = details || "Unknown Ollama error";
    try {
      const parsed = JSON.parse(details);
      if (typeof parsed.error === "string") upstreamMessage = parsed.error;
    } catch {}

    const statusCode =
      response.status >= 400 && response.status < 500
        ? response.status
        : 502;

    throw Object.assign(
      new Error(upstreamMessage),
      { statusCode }
    );
  }

  if (!response.body) {
    throw Object.assign(new Error("Ollama returned an empty stream."), {
      statusCode: 502,
    });
  }

  return async function* () {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let streamFinished = false;

    const processLine = (line) => {
      if (!line.trim()) return false;

      let data;
      try {
        data = JSON.parse(line);
      } catch {
        throw new Error("Ollama returned invalid streaming data.");
      }

      if (data.error) {
        throw new Error(`Ollama error: ${data.error}`);
      }

      if (data.done) {
        streamFinished = true;
      }

      if (typeof data.message?.content === "string" && data.message.content) {
        return data.message.content;
      }

      return false;
    };

    while (!streamFinished) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });

      let newlineIndex = buffer.indexOf("\n");
      while (newlineIndex !== -1) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);

        const content = processLine(line);
        if (typeof content === "string") yield content;
        if (streamFinished) break;

        newlineIndex = buffer.indexOf("\n");
      }

      if (done) {
        const content = processLine(buffer.trim());
        if (typeof content === "string") yield content;
        buffer = "";
        break;
      }
    }

    reader.releaseLock();
  };
};

export const getOllamaModels = async () => {
  let response;
  try {
    response = await fetch(`${ollamaConfig.baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw Object.assign(new Error("Could not retrieve models from Ollama."), {
      statusCode: error.name === "TimeoutError" ? 504 : 502,
    });
  }

  if (!response.ok) {
    throw Object.assign(
      new Error(`Ollama model list failed (${response.status}).`),
      { statusCode: 502 }
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw Object.assign(new Error("Ollama returned an invalid model list."), {
      statusCode: 502,
    });
  }
  if (!Array.isArray(data.models)) {
    throw Object.assign(new Error("Ollama returned an invalid model list."), {
      statusCode: 502,
    });
  }

  return data.models
    .map((model) => model.name)
    .filter((name) => typeof name === "string" && name.length > 0);
};
