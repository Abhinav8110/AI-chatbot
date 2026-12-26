import { asyncHandler } from "../utils/asyncHandler.js";
import { generateChatResponse } from "../services/ollama.service.js";

const allowedRoles = new Set(["user", "assistant"]);

export const postChat = asyncHandler(async (req, res) => {
  const { messages } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      success: false,
      message: "messages must be a non-empty array.",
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

  const reply = await generateChatResponse(validMessages);

  res.status(200).json({ success: true, reply });
});
