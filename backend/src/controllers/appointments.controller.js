const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const { HttpError, asyncHandler, isObjectId } = require("../utils/http");
const {
  STATUSES, isValidDateString, isValidTimeString, generateSlots, isPastSlot,
  canCancel, canTransition, makeSlotKey, toDate,
} = require("../utils/validators");
const { notifyUser, notifyRole } = require("../utils/sockets");

const populate = (q) => q.populate("patientId", "name email contactNumber").populate("doctorId", "name specialization");
const dateLabel = (a) => `${a.appointmentDate.toISOString().slice(0, 10)} at ${a.appointmentTime}`;

async function getOwnedDoctor(user) {
  return Doctor.findOne({ userId: user._id });
}

// Is this user allowed to see/manage the appointment?
async function assertAccess(user, appt) {
  if (user.role === "admin") return;
  if (user.role === "patient" && appt.patientId.equals(user._id)) return;
  if (user.role === "doctor") {
    const doc = await getOwnedDoctor(user);
    if (doc && appt.doctorId.equals(doc._id)) return;
  }
  throw new HttpError(403, "You do not have access to this appointment");
}

const load = async (id) => {
  const appt = await Appointment.findById(id);
  if (!appt) throw new HttpError(404, "Appointment not found");
  return appt;
};

const sendPopulated = async (res, status, id) => res.status(status).json(await populate(Appointment.findById(id)));

const list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === "patient") filter.patientId = req.user._id;
  if (req.user.role === "doctor") {
    const doc = await getOwnedDoctor(req.user);
    if (!doc) return res.status(200).json([]);
    filter.doctorId = doc._id;
  }
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.user.role === "admin" && isObjectId(req.query.doctorId)) filter.doctorId = req.query.doctorId;
  res.status(200).json(await populate(Appointment.find(filter).sort({ appointmentDate: -1, appointmentTime: 1 })));
});

const getOne = asyncHandler(async (req, res) => {
  const appt = await load(req.params.id);
  await assertAccess(req.user, appt);
  await sendPopulated(res, 200, appt._id);
});

// Patient books an appointment in an available slot
const create = asyncHandler(async (req, res) => {
  const { doctorId, appointmentDate, appointmentTime, reason } = req.body || {};
  const errors = [];
  if (!isObjectId(doctorId)) errors.push("a valid doctorId is required");
  if (!isValidDateString(appointmentDate)) errors.push("appointmentDate must be YYYY-MM-DD");
  if (!isValidTimeString(appointmentTime)) errors.push("appointmentTime must be HH:MM");
  if (errors.length) throw new HttpError(400, errors.join("; "));
  if (isPastSlot(appointmentDate, appointmentTime)) throw new HttpError(400, "Cannot book a time in the past");

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  if (!generateSlots(doctor.availability, appointmentDate).includes(appointmentTime))
    throw new HttpError(400, "Doctor is not available at the requested time");

  let appt;
  try {
    appt = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      appointmentDate: toDate(appointmentDate),
      appointmentTime,
      reason: typeof reason === "string" ? reason : "",
      slotKey: makeSlotKey(doctorId, appointmentDate, appointmentTime),
    });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, "This time slot is already booked");
    throw err;
  }

  const payload = {
    type: "appointment:new",
    message: `New appointment: ${req.user.name} on ${dateLabel(appt)}`,
    appointmentId: appt._id,
  };
  notifyUser(doctor.userId, payload);
  notifyRole("admin", payload);
  await sendPopulated(res, 201, appt._id);
});

// Cancel an active appointment (patient: own only; doctor/admin: any they can access)
const cancel = asyncHandler(async (req, res) => {
  const appt = await load(req.params.id);
  await assertAccess(req.user, appt);
  if (!canCancel(appt.status)) throw new HttpError(409, `Cannot cancel an appointment that is ${appt.status}`);
  appt.status = "cancelled";
  appt.slotKey = undefined; // frees the slot for other patients
  await appt.save();

  const doctor = await Doctor.findById(appt.doctorId);
  const payload = {
    type: "appointment:cancelled",
    message: `${req.user.name} cancelled the appointment on ${dateLabel(appt)}`,
    appointmentId: appt._id,
  };
  if (req.user.role === "patient") {
    if (doctor) notifyUser(doctor.userId, payload);
    notifyRole("admin", payload);
  } else {
    notifyUser(appt.patientId, payload);
  }
  await sendPopulated(res, 200, appt._id);
});

// Doctor/admin changes the status (confirm, complete, cancel)
const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(", ")}`);
  const appt = await load(req.params.id);
  await assertAccess(req.user, appt);
  if (!canTransition(appt.status, status)) throw new HttpError(409, `Cannot change status from ${appt.status} to ${status}`);
  appt.status = status;
  if (status === "cancelled") appt.slotKey = undefined;
  await appt.save();
  notifyUser(appt.patientId, {
    type: `appointment:${status}`,
    message: `Your appointment on ${dateLabel(appt)} is now ${status}`,
    appointmentId: appt._id,
  });
  await sendPopulated(res, 200, appt._id);
});

// Admin only
const remove = asyncHandler(async (req, res) => {
  const deleted = await Appointment.findByIdAndDelete(req.params.id);
  if (!deleted) throw new HttpError(404, "Appointment not found");
  res.sendStatus(204);
});

module.exports = { list, getOne, create, cancel, updateStatus, remove };
