import { useEffect, useRef, useState } from "react";
import ChatInput from "../components/ChatInput.jsx";
import ChatWindow from "../components/ChatWindow.jsx";
import Icon from "../components/Icon.jsx";
import Sidebar from "../components/Sidebar.jsx";
import { useChat } from "../hooks/useChat.js";
import { getAvailableModels } from "../services/modelService.js";

const DEFAULT_MODEL = "qwen2.5:3b";

function readPreference(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (error) {
    console.error(`Could not read ${key} preference.`, error);
    return fallback;
  }
}

export default function Chat() {
  const {
    conversations,
    messages,
    activeConversationId,
    loading,
    error,
    setError,
    sendMessage,
    newChat,
    selectConversation,
    clearConversation,
    deleteConversation,
    stopGeneration,
    regenerate,
  } = useChat();
  const [theme, setTheme] = useState(() => readPreference("ai-assistant-theme", "dark"));
  const [selectedModel, setSelectedModel] = useState(() =>
    readPreference("ai-assistant-model", DEFAULT_MODEL)
  );
  const [models, setModels] = useState([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getAvailableModels()
      .then((availableModels) => {
        if (cancelled) return;
        setModels(availableModels);
        if (availableModels.length && !availableModels.includes(selectedModel)) {
          setSelectedModel(availableModels[0]);
        }
      })
      .catch((modelError) => {
        if (!cancelled) setError(modelError.message);
      })
      .finally(() => {
        if (!cancelled) setModelsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ai-assistant-theme", theme);
    } catch (storageError) {
      console.error("Could not save theme preference.", storageError);
    }
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("ai-assistant-model", selectedModel);
    } catch (storageError) {
      console.error("Could not save model preference.", storageError);
    }
  }, [selectedModel]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, scrollTick]);

  const handleSend = (text, image) => {
    sendMessage(text, selectedModel, image);
    setScrollTick((tick) => tick + 1);
  };

  const handleNewChat = () => {
    newChat();
    setMobileSidebarOpen(false);
  };

  const handleMenu = () => {
    setSidebarCollapsed((collapsed) => !collapsed);
    setMobileSidebarOpen(true);
  };

  const modelOptions = models.length ? models : [selectedModel || DEFAULT_MODEL];
  const currentConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId
  );

  return (
    <main className="app-shell" data-theme={theme}>
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewChat={handleNewChat}
        onSelectConversation={selectConversation}
        onDeleteConversation={deleteConversation}
        search={search}
        onSearchChange={setSearch}
        theme={theme}
        onToggleTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        open={mobileSidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => { setMobileSidebarOpen(false); setSidebarCollapsed(false); }}
      />

      <section className={`main-panel ${sidebarCollapsed ? "main-panel-expanded" : ""}`}>
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-button" onClick={handleMenu} aria-label="Toggle sidebar">
              <Icon name="menu" />
            </button>
            <div className="topbar-title">
              <span className="topbar-heading">{currentConversation?.title || "New conversation"}</span>
              <span className="topbar-caption">Private · Runs locally</span>
            </div>
          </div>
          <div className="topbar-actions">
            <label className="model-picker">
              <span className={`model-status ${modelsLoading ? "status-loading" : ""}`} />
              <select
                aria-label="Select Ollama model"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
                disabled={modelsLoading || !models.length}
              >
                {modelsLoading ? <option>Loading models…</option> : modelOptions.map((model) => (
                  <option value={model} key={model}>{model}</option>
                ))}
              </select>
              <span className="model-label">MODEL</span>
            </label>
            <button
              className="icon-button clear-conversation"
              onClick={clearConversation}
              disabled={!messages.length || loading}
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <Icon name="trash" size={17} />
            </button>
          </div>
        </header>

        <ChatWindow
          messages={messages}
          loading={loading}
          bottomRef={bottomRef}
          onPrompt={handleSend}
          onRegenerate={() => regenerate(selectedModel)}
          model={selectedModel}
        />

        <footer className="composer-area">
          {error && (
            <div className="error-message" role="alert">
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss notification"><Icon name="close" size={15} /></button>
            </div>
          )}
          <div className="composer-wrap">
            <ChatInput onSend={handleSend} onStop={stopGeneration} loading={loading} />
            <p className="disclaimer">AI can make mistakes. Check important information.</p>
          </div>
        </footer>
      </section>
    </main>
  );
}
