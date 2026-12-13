import { useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, contactNumber: user.contactNumber || "", password: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    const body = { name: form.name, contactNumber: form.contactNumber };
    if (form.password) body.password = form.password;
    try {
      const data = await api("/auth/me", { method: "PUT", body });
      setUser(data.user);
      setForm({ ...form, password: "" });
      setMsg("Profile updated");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="card narrow">
      <h2>My profile</h2>
      <p className="hint">{user.email} &middot; {user.role}</p>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <form onSubmit={submit} className="stack">
        <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input placeholder="Contact number" value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} />
        <input type="password" placeholder="New password (leave blank to keep)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit">Save</button>
      </form>
    </div>
  );
}
