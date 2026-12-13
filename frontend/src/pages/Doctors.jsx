import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Doctors() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [spec, setSpec] = useState("");
  const [selected, setSelected] = useState(null);
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState([]);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDoctors = async () => {
    try {
      setDoctors(await api(`/doctors?specialization=${encodeURIComponent(spec)}`));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    loadDoctors();
  }, [spec]);

  const loadSlots = async () => {
    if (!selected || !date) return;
    try {
      setSlots((await api(`/doctors/${selected._id}/slots?date=${date}`)).slots);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    loadSlots();
  }, [selected, date]);

  const book = async (time) => {
    setError("");
    setSuccess("");
    try {
      await api("/appointments", { method: "POST", body: { doctorId: selected._id, appointmentDate: date, appointmentTime: time, reason } });
      setSuccess(`Appointment booked with ${selected.name} on ${date} at ${time}`);
      setReason("");
      loadSlots();
    } catch (e) {
      setError(e.message);
      loadSlots();
    }
  };

  return (
    <section className="card">
      <h2>Available doctors</h2>
      <div className="row">
        <input placeholder="Filter by specialization" value={spec} onChange={(e) => setSpec(e.target.value)} />
      </div>
      {error && <p className="error">{error}</p>}
      {success && <p className="success">{success}</p>}
      <div className="grid">
        {doctors.map((d) => (
          <div key={d._id} className={`doctor ${selected?._id === d._id ? "selected" : ""}`}>
            <h3>{d.name}</h3>
            <p><strong>{d.specialization}</strong></p>
            <p>{d.qualifications}</p>
            <p className="hint">
              {d.availability.length === 0 ? "No availability set" : d.availability.map((a) => `${a.day.slice(0, 3)} ${a.startTime}-${a.endTime}`).join(", ")}
            </p>
            {user.role === "patient" && (
              <button onClick={() => { setSelected(d); setError(""); setSuccess(""); }}>Book appointment</button>
            )}
          </div>
        ))}
        {doctors.length === 0 && <p>No doctors found.</p>}
      </div>

      {selected && (
        <div className="card inner">
          <h3>Book with {selected.name}</h3>
          <div className="row">
            <input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} />
            <input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {slots.length === 0 ? (
            <p>The doctor has no slots on this date.</p>
          ) : (
            <div className="slots">
              {slots.map((s) => (
                <button key={s.time} disabled={!s.available} className={s.available ? "" : "secondary"} onClick={() => book(s.time)}>
                  {s.time}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
