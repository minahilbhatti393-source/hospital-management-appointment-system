import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const empty = { name: "", email: "", password: "", contactNumber: "", role: "patient" };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setUsers(await api("/users"));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api("/users", { method: "POST", body: form });
      setForm(empty);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const changeRole = async (u, role) => {
    setError("");
    try {
      await api(`/users/${u._id}`, { method: "PUT", body: { role } });
    } catch (err) {
      setError(err.message);
    }
    load();
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}?`)) return;
    setError("");
    try {
      await api(`/users/${u._id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="card">
      <h2>Manage users</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={create} className="row">
        <input placeholder="Name" value={form.name} onChange={set("name")} required />
        <input type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
        <input type="password" placeholder="Password" value={form.password} onChange={set("password")} required />
        <input placeholder="Contact number" value={form.contactNumber} onChange={set("contactNumber")} />
        <select value={form.role} onChange={set("role")}>
          <option>patient</option><option>doctor</option><option>admin</option>
        </select>
        <button type="submit">Add user</button>
      </form>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Contact</th><th>Role</th><th>Actions</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.contactNumber}</td>
              <td>
                <select value={u.role} disabled={u._id === me._id} onChange={(e) => changeRole(u, e.target.value)}>
                  <option>patient</option><option>doctor</option><option>admin</option>
                </select>
              </td>
              <td><button className="danger" disabled={u._id === me._id} onClick={() => remove(u)}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
