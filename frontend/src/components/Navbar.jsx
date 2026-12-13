import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <header className="navbar">
      <strong>Hospital Appointments</strong>
      <nav>
        <NavLink to="/" end>Doctors</NavLink>
        <NavLink to="/appointments">Appointments</NavLink>
        {user.role === "doctor" && <NavLink to="/availability">My availability</NavLink>}
        {user.role === "admin" && <NavLink to="/admin/doctors">Manage doctors</NavLink>}
        {user.role === "admin" && <NavLink to="/admin/users">Manage users</NavLink>}
        <NavLink to="/profile">Profile</NavLink>
      </nav>
      <span>
        {user.name} ({user.role}){" "}
        <button className="secondary" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
      </span>
    </header>
  );
}
