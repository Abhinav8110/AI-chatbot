import { Router } from "express";
import { getOllamaModels } from "../services/ollama.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/", asyncHandler(async (req, res) => {
  const models = await getOllamaModels();
  res.json({ success: true, models });
}));

export default router;
