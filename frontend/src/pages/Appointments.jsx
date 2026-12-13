import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Appointments() {
  const { user, lastEvent } = useAuth();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setItems(await api(`/appointments${status ? `?status=${status}` : ""}`));
    } catch (e) {
      setError(e.message);
    }
  };
  // Reload on filter change and whenever a real-time notification arrives
  useEffect(() => {
    load();
  }, [status, lastEvent]);

  const act = async (fn) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
    load();
  };

  const setStatusOf = (id, s) => act(() => api(`/appointments/${id}/status`, { method: "PUT", body: { status: s } }));
  const cancel = (id) => act(() => api(`/appointments/${id}/cancel`, { method: "PUT" }));
  const remove = (id) => window.confirm("Delete this appointment record?") && act(() => api(`/appointments/${id}`, { method: "DELETE" }));

  return (
    <section className="card">
      <h2>{user.role === "patient" ? "My appointments" : "Appointments"}</h2>
      <div className="row">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["booked", "confirmed", "completed", "cancelled"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Date</th><th>Time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {items.map((a) => {
            const active = a.status === "booked" || a.status === "confirmed";
            return (
              <tr key={a._id}>
                <td>{a.appointmentDate.slice(0, 10)}</td>
                <td>{a.appointmentTime}</td>
                <td>{a.patientId?.name}</td>
                <td>{a.doctorId?.name} <span className="hint">({a.doctorId?.specialization})</span></td>
                <td>{a.reason}</td>
                <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                <td>
                  {user.role !== "patient" && a.status === "booked" && <button onClick={() => setStatusOf(a._id, "confirmed")}>Confirm</button>}
                  {user.role !== "patient" && a.status === "confirmed" && <button onClick={() => setStatusOf(a._id, "completed")}>Complete</button>}
                  {active && <button className="danger" onClick={() => cancel(a._id)}>Cancel</button>}
                  {user.role === "admin" && <button className="secondary" onClick={() => remove(a._id)}>Delete</button>}
                </td>
              </tr>
            );
          })}
          {items.length === 0 && <tr><td colSpan="7">No appointments.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
