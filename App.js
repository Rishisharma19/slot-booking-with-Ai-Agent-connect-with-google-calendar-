import React, { useState, useEffect } from "react";

const styles = {
  app: { fontFamily: "sans-serif", background: "#0a0a0f", color: "#e8e8f0", minHeight: "100vh", display: "flex", flexDirection: "column" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderBottom: "1px solid #222", background: "#111" },
  brand: { fontSize: 20, fontWeight: 800, color: "#a78bfa" },
  nav: { display: "flex", gap: 8 },
  authBtn: { background: "#7c6dfa", color: "white", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13, textDecoration: "none" },
  connected: { color: "#34d399", fontSize: 13 },
  main: { flex: 1, maxWidth: 800, margin: "0 auto", width: "100%", padding: "0 24px", display: "flex", flexDirection: "column" },
  chatWrap: { flex: 1, display: "flex", flexDirection: "column", height: "calc(100vh - 120px)" },
  messages: { flex: 1, overflowY: "auto", padding: "20px 0", display: "flex", flexDirection: "column", gap: 12 },
  empty: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: "#888", textAlign: "center" },
  msgUser: { alignSelf: "flex-end", background: "#7c6dfa", color: "white", padding: "10px 14px", borderRadius: 12, maxWidth: "75%", fontSize: 14 },
  msgAi: { alignSelf: "flex-start", background: "#1a1a24", border: "1px solid #222", padding: "10px 14px", borderRadius: 12, maxWidth: "75%", fontSize: 14, whiteSpace: "pre-wrap" },
  inputArea: { padding: "16px 0", borderTop: "1px solid #222", display: "flex", gap: 8 },
  input: { flex: 1, background: "#1a1a24", border: "1px solid #333", borderRadius: 10, padding: "10px 14px", color: "#e8e8f0", fontSize: 14, outline: "none" },
  sendBtn: { background: "#7c6dfa", border: "none", color: "white", padding: "10px 18px", borderRadius: 10, cursor: "pointer", fontSize: 16 },
  chip: { background: "#1a1a24", border: "1px solid #333", borderRadius: 20, padding: "8px 14px", fontSize: 13, color: "#888", cursor: "pointer" },
  slotFree: { background: "#34d39922", border: "1px solid #34d39944", borderRadius: 8, padding: "8px 10px", fontSize: 12, color: "#34d399", textAlign: "center" },
  slotBusy: { background: "#1a1a24", border: "1px solid #333", borderRadius: 8, padding: "8px 10px", fontSize: 12, color: "#555", textAlign: "center" },
  apptCard: { background: "#1a1a24", border: "1px solid #222", borderRadius: 10, padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  dateInput: { background: "#1a1a24", border: "1px solid #333", borderRadius: 8, padding: "8px 12px", color: "#e8e8f0", fontSize: 14, marginBottom: 12 },
  slotsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px,1fr))", gap: 8, marginBottom: 24 },
  navBtn: { background: "none", border: "none", color: "#888", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 14 },
  navBtnActive: { background: "#7c6dfa22", border: "none", color: "#a78bfa", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 14 },
};

const SUGGESTIONS = ["Book appointment tomorrow at 3 PM", "Show upcoming appointments", "What slots are free Friday?"];

export default function App() {
  const [status, setStatus] = useState("disconnected");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [page, setPage] = useState("chat");
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "success") {
      window.history.replaceState({}, "", "/");
      setStatus("connected");
      return;
    }
    fetch("http://localhost:5000/auth/status", { credentials: "include" })
      .then(r => r.json())
      .then(d => setStatus(d.authenticated ? "connected" : "disconnected"))
      .catch(() => setStatus("disconnected"));
  }, []);

  useEffect(() => {
    if (status === "connected" && page === "appointments") {
      fetchAppointments();
      fetchSlots(date);
    }
  }, [status, page]);

  const fetchAppointments = () => {
    fetch("http://localhost:5000/api/appointments/upcoming?max=10", { credentials: "include" })
      .then(r => r.json()).then(d => setAppointments(d.appointments || [])).catch(console.error);
  };

  const fetchSlots = (d) => {
    fetch("http://localhost:5000/api/appointments/slots?date=" + d, { credentials: "include" })
      .then(r => r.json()).then(data => setSlots(data.slots || [])).catch(console.error);
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: msg }]);
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/ai/chat", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, sessionId })
      });
      const data = await res.json();
      setSessionId(data.sessionId);
      setMessages(prev => [...prev, { role: "ai", text: data.message }]);
    } catch {
      setMessages(prev => [...prev, { role: "ai", text: "Error: Backend se connect nahi ho pa raha." }]);
    }
    setLoading(false);
  };

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={styles.brand}>◈ BookAI</div>
        <div style={styles.nav}>
          <button style={page === "chat" ? styles.navBtnActive : styles.navBtn} onClick={() => setPage("chat")}>AI Chat</button>
          <button style={page === "appointments" ? styles.navBtnActive : styles.navBtn} onClick={() => setPage("appointments")}>Appointments</button>
        </div>
        {status === "connected"
          ? <span style={styles.connected}>● Connected</span>
          : <a href="http://localhost:5000/auth/google" style={styles.authBtn}>Connect Google</a>}
      </header>

      <div style={styles.main}>
        {status !== "connected" && (
          <div style={{background:"#7c6dfa22",padding:"10px 16px",borderBottom:"1px solid #7c6dfa44",fontSize:13,display:"flex",gap:12,alignItems:"center"}}>
            <span style={{color:"#a78bfa"}}>Connect your Google Calendar to book appointments</span>
            <a href="http://localhost:5000/auth/google" style={styles.authBtn}>Connect Now</a>
          </div>
        )}

        {page === "chat" && (
          <div style={styles.chatWrap}>
            <div style={styles.messages}>
              {messages.length === 0 ? (
                <div style={styles.empty}>
                  <div style={{fontSize:40}}>◈</div>
                  <h2 style={{color:"#e8e8f0"}}>BookAI Assistant</h2>
                  <p>Ask me to book or manage your appointments</p>
                  <div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginTop:8}}>
                    {SUGGESTIONS.map(suggestion => (
                      <button key={suggestion} style={styles.chip} onClick={() => sendMessage(suggestion)}>{suggestion}</button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} style={m.role === "user" ? styles.msgUser : styles.msgAi}>{m.text}</div>
                ))
              )}
              {loading && <div style={styles.msgAi}>Thinking...</div>}
            </div>
            <div style={styles.inputArea}>
              <input style={styles.input} placeholder="Ask me to book an appointment..." value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <button style={styles.sendBtn} onClick={() => sendMessage()}>↑</button>
            </div>
          </div>
        )}

        {page === "appointments" && (
          <div style={{padding:"20px 0"}}>
            <h2 style={{marginBottom:16}}>Check Availability</h2>
            <input type="date" style={styles.dateInput} value={date}
              onChange={e => { setDate(e.target.value); fetchSlots(e.target.value); }} />
            <div style={styles.slotsGrid}>
              {slots.map(slot => (
                <div key={slot.start} style={slot.available ? styles.slotFree : styles.slotBusy}>
                  {slot.label}<br/><span style={{fontSize:10}}>{slot.available ? "Free" : "Busy"}</span>
                </div>
              ))}
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <h2>Upcoming</h2>
              <button style={styles.navBtn} onClick={fetchAppointments}>Refresh</button>
            </div>
            {appointments.length === 0
              ? <p style={{color:"#888"}}>No upcoming appointments. Use AI chat to book one!</p>
              : appointments.map(appt => (
                <div key={appt.id} style={styles.apptCard}>
                  <div>
                    <div style={{fontWeight:600}}>{appt.title || "Untitled"}</div>
                    <div style={{fontSize:12,color:"#888"}}>{appt.start ? new Date(appt.start).toLocaleString("en-IN") : ""}</div>
                  </div>
                  {appt.htmlLink && <a href={appt.htmlLink} target="_blank" rel="noreferrer" style={styles.authBtn}>Open</a>}
                </div>
              ))
            }
          </div>
        )}
      </div>
    </div>
  );
}
