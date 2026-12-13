import { useEffect, useState } from "react";
import { api } from "../api.js";
import AvailabilityEditor from "../components/AvailabilityEditor.jsx";

export default function DoctorAvailability() {
  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/doctors/me")
      .then((d) => {
        setDoctor(d);
        setAvailability(d.availability);
      })
      .catch((e) => setError(e.message));
  }, []);

  const save = async () => {
    setMsg("");
    setError("");
    try {
      await api(`/doctors/${doctor._id}/availability`, { method: "PUT", body: { availability } });
      setMsg("Availability saved");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="card narrow">
      <h2>My availability</h2>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      {doctor && (
        <>
          <AvailabilityEditor value={availability} onChange={setAvailability} />
          <p><button onClick={save}>Save availability</button></p>
        </>
      )}
    </section>
  );
}
