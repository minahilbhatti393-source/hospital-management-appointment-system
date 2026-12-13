const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Edits a doctor's weekly availability: [{ day, startTime, endTime }]
export default function AvailabilityEditor({ value, onChange }) {
  const update = (i, field, v) => onChange(value.map((row, idx) => (idx === i ? { ...row, [field]: v } : row)));
  return (
    <div>
      {value.map((row, i) => (
        <div className="row" key={i}>
          <select value={row.day} onChange={(e) => update(i, "day", e.target.value)}>
            {DAYS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input type="time" value={row.startTime} onChange={(e) => update(i, "startTime", e.target.value)} />
          <input type="time" value={row.endTime} onChange={(e) => update(i, "endTime", e.target.value)} />
          <button type="button" className="danger" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="secondary" onClick={() => onChange([...value, { day: "Monday", startTime: "09:00", endTime: "13:00" }])}>
        + Add time range
      </button>
    </div>
  );
}
