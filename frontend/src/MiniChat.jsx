import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Sparkles, Plus, Bot, User, LoaderCircle } from "lucide-react";
import "./MiniChat.css";

export default function MiniChat({ api, token, projectId }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  async function sendMessage(e) {
    e?.preventDefault();
    const text = message.trim();
    if (!text || sending) return;
    if (!token) { setError("Please sign in again."); return; }

    const previous = messages;
    setMessages([...previous, { role: "user", content: text }]);
    setMessage("");
    setSending(true);
    setError("");

    try {
      const response = await fetch(`${api}/chat/ask`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          project_id: projectId ? Number(projectId) : null,
          history: previous.slice(-12)
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "The assistant could not respond.");
      if (!data.answer) throw new Error("The assistant returned an empty response.");
      setMessages(current => [...current, { role: "assistant", content: data.answer }]);
    } catch (err) {
      setError(err.message || "Unable to connect to the assistant.");
    } finally {
      setSending(false);
    }
  }

  function startNewChat() { setMessages([]); setMessage(""); setError(""); }

  return (
    <div className="mini-chat-root">
      {!open && (
        <button type="button" className="mini-chat-launcher" onClick={() => setOpen(true)} aria-label="Open BriefReady AI Assistant">
          <MessageCircle size={24} /><span>Ask AI</span>
        </button>
      )}

      {open && (
        <section className="mini-chat-window">
          <header className="mini-chat-header">
            <div className="mini-chat-brand">
              <div className="mini-chat-logo"><Sparkles size={20} /></div>
              <div><strong>BriefReady AI</strong><small>Workspace Assistant</small></div>
            </div>
            <div className="mini-chat-actions">
              <button type="button" onClick={startNewChat} title="New conversation"><Plus size={19} /></button>
              <button type="button" onClick={() => setOpen(false)} title="Close assistant"><X size={19} /></button>
            </div>
          </header>

          <div className="mini-chat-context">
            <span className="mini-chat-dot" />
            {projectId ? "Project context enabled" : "General assistant"}
          </div>

          <div className="mini-chat-messages">
            {messages.length === 0 && (
              <div className="mini-chat-welcome">
                <div className="mini-chat-welcome-icon"><Sparkles size={26} /></div>
                <h3>How can I help you?</h3>
                <p>Ask me about requirements, software development, project planning or BriefReady.</p>
                <div className="mini-chat-suggestions">
                  {["Explain my project requirements", "What is a good software development workflow?", "How can I improve requirement clarity?"].map(item => (
                    <button type="button" key={item} onClick={() => setMessage(item)}>{item}</button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div key={index} className={`mini-chat-message ${item.role === "user" ? "user" : "assistant"}`}>
                <div className="mini-chat-avatar">{item.role === "user" ? <User size={16} /> : <Bot size={17} />}</div>
                <div className="mini-chat-bubble">{item.content}</div>
              </div>
            ))}

            {sending && (
              <div className="mini-chat-message assistant">
                <div className="mini-chat-avatar"><Bot size={17} /></div>
                <div className="mini-chat-bubble mini-chat-thinking">
                  <LoaderCircle size={16} className="mini-chat-spinner" /> Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && <div className="mini-chat-error">{error}</div>}

          <form className="mini-chat-input-area" onSubmit={sendMessage}>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Ask BriefReady AI anything..."
              rows={2}
              maxLength={4000}
              disabled={sending}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
              }}
            />
            <button type="submit" disabled={!message.trim() || sending} aria-label="Send message"><Send size={19} /></button>
          </form>

          <footer className="mini-chat-footer">AI can make mistakes. Verify important information.</footer>
        </section>
      )}
    </div>
  );
}