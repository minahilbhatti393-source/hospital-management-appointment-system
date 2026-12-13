// Pure helper functions (easy to unit test, no database needed)
const EMAIL = /^\S+@\S+\.\S+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ACTIVE_STATUSES = ["booked", "confirmed"];
const STATUSES = ["booked", "confirmed", "completed", "cancelled"];
const TRANSITIONS = {
  booked: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const isValidEmail = (e) => typeof e === "string" && EMAIL.test(e.trim());
const isValidPassword = (p) => typeof p === "string" && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const isValidTimeString = (t) => typeof t === "string" && TIME.test(t);
const isValidDateString = (s) => {
  if (typeof s !== "string" || !DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const toDate = (dateStr) => new Date(`${dateStr}T00:00:00Z`);
const weekdayOf = (dateStr) => DAYS[toDate(dateStr).getUTCDay()];

function validateRegistration({ name, email, password, contactNumber } = {}) {
  const errors = [];
  if (typeof name !== "string" || name.trim().length < 2) errors.push("name is required (min 2 characters)");
  if (!isValidEmail(email)) errors.push("a valid email is required");
  if (!isValidPassword(password)) errors.push("password must be at least 8 characters and contain a letter and a number");
  if (contactNumber !== undefined && contactNumber !== "" && !/^[0-9+()\-\s]{6,20}$/.test(contactNumber))
    errors.push("contactNumber is invalid");
  return errors;
}

function validateAvailability(availability) {
  if (!Array.isArray(availability)) return ["availability must be an array"];
  const errors = [];
  availability.forEach((a, i) => {
    if (!a || !DAYS.includes(a.day)) errors.push(`availability[${i}].day is invalid`);
    else if (!isValidTimeString(a.startTime) || !isValidTimeString(a.endTime))
      errors.push(`availability[${i}] needs startTime and endTime (HH:MM)`);
    else if (toMinutes(a.startTime) >= toMinutes(a.endTime)) errors.push(`availability[${i}] startTime must be before endTime`);
  });
  return errors;
}

// Generate bookable time slots (default 30 min) for a doctor on a given date
function generateSlots(availability, dateStr, step = 30) {
  const day = weekdayOf(dateStr);
  const times = new Set();
  (availability || [])
    .filter((a) => a.day === day)
    .forEach((a) => {
      for (let t = toMinutes(a.startTime); t + step <= toMinutes(a.endTime); t += step) times.add(toTime(t));
    });
  return [...times].sort();
}

// True if the slot is not in the future (server local time)
function isPastSlot(dateStr, timeStr, now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return `${dateStr} ${timeStr}` <= `${today} ${clock}`;
}

const canCancel = (status) => ACTIVE_STATUSES.includes(status);
const canTransition = (from, to) => (TRANSITIONS[from] || []).includes(to);
const makeSlotKey = (doctorId, dateStr, timeStr) => `${doctorId}_${dateStr}_${timeStr}`;

module.exports = {
  DAYS, STATUSES, ACTIVE_STATUSES,
  isValidEmail, isValidPassword, isValidDateString, isValidTimeString,
  validateRegistration, validateAvailability, generateSlots, isPastSlot,
  canCancel, canTransition, makeSlotKey, toDate, weekdayOf,
};
