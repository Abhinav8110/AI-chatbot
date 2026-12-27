import { asyncHandler } from "../utils/asyncHandler.js";
import { createChatStream, resolveVisionModel } from "../services/ollama.service.js";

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

  // Keep history bounded and accept text plus optional base64 images.
  const validMessages = messages.slice(-20).map((message) => {
    if (!message) {
      throw Object.assign(new Error("Each message needs a valid role and content."), {
        statusCode: 400,
      });
    }

    const hasValidImageArray =
      message.images === undefined ||
      (Array.isArray(message.images) &&
        message.images.length <= 3 &&
        message.images.every((image) => typeof image === "string"));

    if (!hasValidImageArray) {
      throw Object.assign(new Error("images must contain up to three base64 image strings."), {
        statusCode: 400,
      });
    }

    const content = typeof message.content === "string" ? message.content.trim() : "";
    const hasImages = Array.isArray(message.images) && message.images.length > 0;

    if (
      !message ||
      !allowedRoles.has(message.role) ||
      (!content && !hasImages)
    ) {
      throw Object.assign(new Error("Each message needs valid content or an image."), {
        statusCode: 400,
      });
    }

    const validMessage = {
      role: message.role,
      content: content.slice(0, 10000),
    };

    if (message.role === "user" && hasImages) {
      validMessage.images = message.images
        .map((image) => image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, "").replace(/\s/g, ""))
        .filter(Boolean);

      const invalidImage = validMessage.images.find((image) => {
        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(image) || image.length > 18_000_000) return true;
        const bytes = Buffer.from(image, "base64");
        const png = bytes.length >= 8 &&
          bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
        const jpeg = bytes.length >= 3 &&
          bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        const webp = bytes.length >= 12 &&
          bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
          bytes.subarray(8, 12).toString("ascii") === "WEBP";
        return !png && !jpeg && !webp;
      });

      if (invalidImage) {
        throw Object.assign(
          new Error("The attached file is not a readable PNG, JPEG, or WebP image."),
          { statusCode: 400 }
        );
      }
    }

    return validMessage;
  });

  const clientAbortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) clientAbortController.abort();
  });

  let ollamaStream;
  try {
    const hasImage = validMessages.some((message) =>
      Array.isArray(message.images) && message.images.length > 0
    );
    let requestModel = model?.trim();
    if (hasImage) {
      requestModel = await resolveVisionModel(requestModel);
    }

    ollamaStream = await createChatStream(
      validMessages,
      clientAbortController.signal,
      requestModel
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
