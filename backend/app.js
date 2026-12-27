import express from "express";
import cors from "cors";
import chatRoutes from "./routes/chat.routes.js";
import modelRoutes from "./routes/models.routes.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  })
);
app.use(express.json({ limit: "20mb" }));

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "AI chatbot backend is healthy." });
});

app.use("/api/chat", chatRoutes);
app.use("/api/models", modelRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
