import React, { useState, useRef, useEffect } from "react";
import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000", withCredentials: true });

const SUGGESTIONS = [
  "Book an appointment tomorrow at 2 PM",
  "Show my upcoming appointments",
  "What slots are free this Friday?",
  "Cancel my next meeting",
];

export default function ChatPage({ isAuthenticated }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: msg }]);
    setLoading(true);
    try {
      const res = await API.post("/api/ai/chat", { message: msg, sessionId });
      setSessionId(res.data.sessionId);
      setMessages((prev) => [...prev, { role: "ai", text: res.data.message }]);
} catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || "Something went wrong. Check backend is running.";
      setMessages((prev) => [...prev, { role: "ai", text: errorMsg }]);
    } finally { setLoading(false); }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="chat-page">
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">◈</div>
            <h2>BookAI Assistant</h2>
            <p>Ask me to book, check, or manage your appointments.</p>
            <div className="chat-suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="suggestion-chip" onClick={() => sendMessage(s)}>{s}</button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <div key={i} className={`message ${m.role}`}>
                <div className="message-avatar">{m.role === "user" ? "👤" : "◈"}</div>
                <div className="message-bubble">{m.text}</div>
              </div>
            ))}
            {loading && (
              <div className="message ai">
                <div className="message-avatar">◈</div>
                <div className="message-bubble message-thinking">
                  <div className="think-dot" /><div className="think-dot" /><div className="think-dot" />
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input-area">
        <div className="chat-input-wrap">
          <textarea
            className="chat-textarea"
            placeholder={isAuthenticated ? "Ask me to book an appointment..." : "Connect Google Calendar first..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
          />
          <button className="chat-send-btn" onClick={() => sendMessage()} disabled={!input.trim() || loading}>↑</button>
        </div>
      </div>
    </div>
  );
}
