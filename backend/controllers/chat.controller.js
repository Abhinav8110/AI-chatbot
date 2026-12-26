import { asyncHandler } from "../utils/asyncHandler.js";
import { createChatStream } from "../services/ollama.service.js";

const allowedRoles = new Set(["user", "assistant"]);

export const postChat = asyncHandler(async (req, res) => {
  const { messages, model } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      success: false,
      message: "messages must be a non-empty array.",
    });
  }
  if (model !== undefined && (typeof model !== "string" || !model.trim() || model.length > 200)) {
    return res.status(400).json({
      success: false,
      message: "model must be a non-empty model name.",
    });
  }

  // Keep the request bounded and accept only simple user/assistant text messages.
  const validMessages = messages.slice(-20).map((message) => {
    if (
      !message ||
      !allowedRoles.has(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim()
    ) {
      throw Object.assign(new Error("Each message needs a valid role and content."), {
        statusCode: 400,
      });
    }

    return {
      role: message.role,
      content: message.content.trim().slice(0, 10000),
    };
  });

  const clientAbortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) clientAbortController.abort();
  });

  let ollamaStream;
  try {
    ollamaStream = await createChatStream(
      validMessages,
      clientAbortController.signal,
      model?.trim()
    );
  } catch (error) {
    throw Object.assign(error, { statusCode: error.statusCode || 502 });
  }

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  let receivedContent = false;

  try {
    for await (const content of ollamaStream()) {
      if (!content || res.destroyed) continue;
      receivedContent = true;
      res.write(`data: ${JSON.stringify({ content })}\n\n`);
    }

    if (!receivedContent) {
      throw new Error("The model returned an empty response.");
    }

    res.write("data: [DONE]\n\n");
  } catch (error) {
    if (!res.destroyed) {
      res.write(
        `event: error\ndata: ${JSON.stringify({
          message: error.message || "The AI response stream failed.",
        })}\n\n`
      );
    }
  } finally {
    if (!res.destroyed) res.end();
  }
});
