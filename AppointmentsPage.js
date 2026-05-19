import React, { useState, useEffect } from "react";
import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000", withCredentials: true });

const formatTime = (iso) => {
  if (!iso) return "All day";
  try {
    return new Date(iso).toLocaleString("en-IN", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch { return iso; }
};

export default function AppointmentsPage({ isAuthenticated }) {
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => { if (isAuthenticated) fetchAppointments(); }, [isAuthenticated]);
  useEffect(() => { if (isAuthenticated && selectedDate) fetchSlots(); }, [selectedDate, isAuthenticated]);

  const fetchAppointments = async () => {
    setLoading(true);
    try { const res = await API.get("/api/appointments/upcoming?max=10"); setAppointments(res.data.appointments || []); }
    catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchSlots = async () => {
    setSlotsLoading(true);
    try { const res = await API.get("/api/appointments/slots?date=" + selectedDate); setSlots(res.data.slots || []); }
    catch (e) { setSlots([]); } finally { setSlotsLoading(false); }
  };

  const handleCancel = async (eventId) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try { await API.delete("/api/appointments/" + eventId); setAppointments((prev) => prev.filter((a) => a.id !== eventId)); }
    catch (e) { alert("Failed to cancel."); }
  };

  if (!isAuthenticated) return <div className="appts-page"><div className="empty-state">Connect your Google Calendar to manage appointments.</div></div>;

  return (
    <div className="appts-page">
      <div className="slot-section">
        <div className="section-label">Check Availability</div>
        <input type="date" className="date-input" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} min={new Date().toISOString().split("T")[0]} />
        {slotsLoading ? <p style={{color:"#888",fontSize:13}}>Loading...</p> : (
          <div className="slots-grid">
            {slots.map((slot) => (
              <div key={slot.start} className={"slot-chip " + (slot.available ? "available" : "unavailable")}>
                {slot.label}<br/><span style={{fontSize:11,opacity:0.7}}>{slot.available ? "Free" : "Busy"}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="appts-header">
        <div className="appts-title">Upcoming</div>
        <button className="refresh-btn" onClick={fetchAppointments}>Refresh</button>
      </div>
      {loading ? <p style={{color:"#888"}}>Loading...</p> : appointments.length === 0 ?
        <div className="empty-state">No upcoming appointments. Use AI chat to book one!</div> : (
        <div className="appts-list">
          {appointments.map((appt) => (
            <div key={appt.id} className="appt-card">
              <div className="appt-info">
                <div className="appt-title">{appt.title || "Untitled"}</div>
                <div className="appt-time">{formatTime(appt.start)}</div>
              </div>
              <div className="appt-actions">
                {appt.htmlLink && <a href={appt.htmlLink} target="_blank" rel="noreferrer" className="appt-link">Open</a>}
                <button className="cancel-btn" onClick={() => handleCancel(appt.id)}>Cancel</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
