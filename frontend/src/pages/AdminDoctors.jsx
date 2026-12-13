import { useEffect, useState } from "react";
import { api } from "../api.js";
import AvailabilityEditor from "../components/AvailabilityEditor.jsx";

const emptyForm = { name: "", specialization: "", qualifications: "", contactNumber: "", email: "", password: "" };

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [availability, setAvailability] = useState([]);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setDoctors(await api("/doctors"));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const reset = () => {
    setForm(emptyForm);
    setAvailability([]);
    setEditId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const body = {
      name: form.name, specialization: form.specialization, qualifications: form.qualifications,
      contactNumber: form.contactNumber, availability,
    };
    try {
      if (editId) await api(`/doctors/${editId}`, { method: "PUT", body });
      else {
        if (form.email) body.account = { email: form.email, password: form.password };
        await api("/doctors", { method: "POST", body });
      }
      reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (d) => {
    setEditId(d._id);
    setForm({ ...emptyForm, name: d.name, specialization: d.specialization, qualifications: d.qualifications, contactNumber: d.contactNumber || "" });
    setAvailability(d.availability);
    window.scrollTo(0, 0);
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete ${d.name}?`)) return;
    setError("");
    try {
      await api(`/doctors/${d._id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="card">
      <h2>Manage doctors</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit} className="stack">
        <h3>{editId ? "Edit doctor" : "Add doctor"}</h3>
        <div className="row">
          <input placeholder="Name" value={form.name} onChange={set("name")} required />
          <input placeholder="Specialization" value={form.specialization} onChange={set("specialization")} required />
          <input placeholder="Qualifications" value={form.qualifications} onChange={set("qualifications")} required />
          <input placeholder="Contact number" value={form.contactNumber} onChange={set("contactNumber")} />
        </div>
        {!editId && (
          <div className="row">
            <input type="email" placeholder="Login email (optional)" value={form.email} onChange={set("email")} />
            <input type="password" placeholder="Login password" value={form.password} onChange={set("password")} required={!!form.email} />
          </div>
        )}
        <h4>Weekly availability</h4>
        <AvailabilityEditor value={availability} onChange={setAvailability} />
        <div>
          <button type="submit">{editId ? "Update doctor" : "Create doctor"}</button>
          {editId && <button type="button" className="secondary" onClick={reset}>Cancel</button>}
        </div>
      </form>
      <table>
        <thead><tr><th>Name</th><th>Specialization</th><th>Qualifications</th><th>Login</th><th>Actions</th></tr></thead>
        <tbody>
          {doctors.map((d) => (
            <tr key={d._id}>
              <td>{d.name}</td><td>{d.specialization}</td><td>{d.qualifications}</td>
              <td>{d.userId ? "Yes" : "No"}</td>
              <td>
                <button className="secondary" onClick={() => edit(d)}>Edit</button>
                <button className="danger" onClick={() => remove(d)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
