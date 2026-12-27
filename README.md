# MERN AI Chatbot (React + Node.js + Ollama + Qwen)

A local AI chatbot starter using React, Express, and Ollama. No paid API key is required.

## Prerequisites
- Node.js 20+ (or a recent LTS release)
- npm
- Ollama installed: https://ollama.com/download

## 1. Download a model
```bash
ollama pull qwen2.5:3b
```

Check it:
```bash
ollama list
```

Ollama normally runs as a background service. If it is not running, start it in a separate terminal:
```bash
ollama serve
```

## 2. Start the backend
Open a terminal:
```bash
cd backend
npm install
```

Copy `.env.example` to `.env` (Windows PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`).

Start:
```bash
npm run dev
```
Backend: http://localhost:5000

## 3. Start the frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, normally http://localhost:5173.

## API
`POST /api/chat`
```json
{
  "messages": [
    { "role": "user", "content": "Explain RAG in simple words" }
  ]
}
```
Returns a server-sent event (SSE) stream:

```text
data: {"content":"The "}

data: {"content":"response "}

data: {"content":"text"}

data: [DONE]
```

Stream errors are delivered as SSE error events:

```text
event: error
data: {"message":"..."}
```

`GET /api/health` checks the backend.
`GET /api/models` returns the models available in the local Ollama installation.

Image recognition: attach an image with the image button, then ask a question or send
without text to receive a description. Ollama vision models (for example `llava`) are
required for image understanding.

Conversations and preferences are saved in the browser's local storage; they are not
stored on the backend or in MongoDB. Saved conversations can be deleted from the
sidebar after confirming in a modal. The chat supports streamed responses, Markdown,
code highlighting, conversation search, and light/dark themes.

## Troubleshooting
- **Model not found:** run `ollama pull qwen2.5:3b` and check `ollama list`.
- **Could not connect to Ollama:** make sure Ollama is running and `OLLAMA_URL` in `backend/.env` is correct.
- **Port in use:** change `PORT` in `backend/.env`.
- **CORS error:** the Vite origin is configured as `http://localhost:5173` in `backend/.env` (`CLIENT_ORIGIN`).
- **Slow first response:** the model may need to load into memory on the first request.

Chat history is stored in browser local storage, not MongoDB.
