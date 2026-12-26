import { useCallback, useState } from "react";
import ConfirmDialog from "./ConfirmDialog.jsx";
import Icon from "./Icon.jsx";

export default function Sidebar({
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  search,
  onSearchChange,
  theme,
  onToggleTheme,
  open,
  collapsed,
  onClose,
}) {
  const [conversationToDelete, setConversationToDelete] = useState(null);
  const closeDeleteDialog = useCallback(() => setConversationToDelete(null), []);
  const filtered = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <button
        className={`sidebar-backdrop ${open ? "is-visible" : ""}`}
        aria-label="Close navigation"
        onClick={onClose}
        tabIndex={open ? 0 : -1}
      />
      <aside className={`sidebar ${open ? "sidebar-open" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Icon name="sparkle" size={19} /></div>
          <span>AI Assistant</span>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close sidebar">
            <Icon name="close" />
          </button>
        </div>

        <button className="new-chat-button" onClick={onNewChat}>
          <Icon name="plus" size={17} /><span>New chat</span>
        </button>

        <label className="search-box">
          <Icon name="search" size={16} />
          <input
            aria-label="Search conversations"
            placeholder="Search conversations"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search && <button className="search-clear" onClick={() => onSearchChange("")} aria-label="Clear search"><Icon name="close" size={14} /></button>}
        </label>

        <div className="history-heading">YOUR CHATS</div>
        <nav className="conversation-list" aria-label="Conversation history">
          {filtered.length ? filtered.map((conversation) => (
            <div className="conversation-entry" key={conversation.id}>
              <button
                className={`conversation-item ${conversation.id === activeConversationId ? "conversation-active" : ""}`}
                onClick={() => { onSelectConversation(conversation.id); onClose(); }}
                title={conversation.title}
              >
                <span className="conversation-dot" />
                <span className="conversation-title">{conversation.title}</span>
              </button>
              <button
                className="conversation-delete"
                onClick={() => setConversationToDelete(conversation)}
                aria-label={`Delete conversation ${conversation.title}`}
                title="Delete conversation"
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          )) : (
            <p className="history-empty">{search ? "No matching conversations" : "Your conversations will appear here."}</p>
          )}
        </nav>

        <div className="sidebar-bottom">
          <button className="sidebar-action" onClick={onToggleTheme}>
            <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
            <span>Switch to {theme === "dark" ? "light" : "dark"} theme</span>
          </button>
          <div className="profile-card">
            <div className="avatar">A</div>
            <div className="profile-copy"><strong>Local user</strong><span>Personal workspace</span></div>
            <span className="profile-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>
      {conversationToDelete && (
        <ConfirmDialog
          title="Delete this conversation?"
          description={`“${conversationToDelete.title}” will be permanently removed from this browser. This action cannot be undone.`}
          onConfirm={() => {
            onDeleteConversation(conversationToDelete.id);
            closeDeleteDialog();
          }}
          onClose={closeDeleteDialog}
        />
      )}
    </>
  );
}
