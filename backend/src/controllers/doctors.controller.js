const Doctor = require("../models/Doctor");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const { HttpError, asyncHandler, pick, escapeRegex } = require("../utils/http");
const {
  validateAvailability, validateRegistration, generateSlots, isValidDateString, isPastSlot, toDate, ACTIVE_STATUSES,
} = require("../utils/validators");

const FIELDS = ["name", "specialization", "qualifications", "availability", "contactNumber"];

const list = asyncHandler(async (req, res) => {
  const filter = {};
  if (typeof req.query.specialization === "string" && req.query.specialization.trim())
    filter.specialization = new RegExp(escapeRegex(req.query.specialization.trim()), "i");
  res.status(200).json(await Doctor.find(filter).sort({ name: 1 }));
});

const getOne = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  res.status(200).json(doctor);
});

const getMine = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) throw new HttpError(404, "No doctor profile is linked to this account");
  res.status(200).json(doctor);
});

// Available time slots for one date, marking those already taken
const slots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!isValidDateString(date)) throw new HttpError(400, "date query parameter must be YYYY-MM-DD");
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  const taken = await Appointment.find({
    doctorId: doctor._id, appointmentDate: toDate(date), status: { $in: ACTIVE_STATUSES },
  }).select("appointmentTime");
  const takenSet = new Set(taken.map((a) => a.appointmentTime));
  res.status(200).json({
    doctorId: doctor._id,
    date,
    slots: generateSlots(doctor.availability, date).map((time) => ({
      time,
      available: !takenSet.has(time) && !isPastSlot(date, time),
    })),
  });
});

// Admin creates a doctor profile; optionally with a login account (account: {email, password})
const create = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  const errors = [];
  ["name", "specialization", "qualifications"].forEach((f) => {
    if (typeof data[f] !== "string" || !data[f].trim()) errors.push(`${f} is required`);
  });
  if (data.availability !== undefined) errors.push(...validateAvailability(data.availability));
  const account = req.body && req.body.account;
  if (account) errors.push(...validateRegistration({ name: data.name || "Doctor", ...account }));
  if (errors.length) throw new HttpError(400, errors.join("; "));

  let user = null;
  if (account) {
    if (await User.exists({ email: account.email.toLowerCase().trim() })) throw new HttpError(409, "Email already registered");
    user = await User.create({
      name: data.name, email: account.email, password: account.password, contactNumber: data.contactNumber, role: "doctor",
    });
  }
  try {
    const doctor = await Doctor.create({ ...data, userId: user ? user._id : null });
    res.status(201).json(doctor);
  } catch (err) {
    if (user) await user.deleteOne();
    throw err;
  }
});

const update = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (data.availability !== undefined) {
    const errors = validateAvailability(data.availability);
    if (errors.length) throw new HttpError(400, errors.join("; "));
  }
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!doctor) throw new HttpError(404, "Doctor not found");
  res.status(200).json(doctor);
});

// A doctor may edit their own availability; an admin may edit any
const setAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  const isOwner = doctor.userId && doctor.userId.equals(req.user._id);
  if (req.user.role !== "admin" && !isOwner) throw new HttpError(403, "You can only edit your own availability");
  const errors = validateAvailability(req.body && req.body.availability);
  if (errors.length) throw new HttpError(400, errors.join("; "));
  doctor.availability = req.body.availability;
  await doctor.save();
  res.status(200).json(doctor);
});

// Restrict: a doctor with any appointment history cannot be deleted
const remove = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new HttpError(404, "Doctor not found");
  if (await Appointment.exists({ doctorId: doctor._id }))
    throw new HttpError(409, "Doctor has appointment records and cannot be deleted");
  if (doctor.userId) await User.deleteOne({ _id: doctor.userId });
  await doctor.deleteOne();
  res.sendStatus(204);
});

module.exports = { list, getOne, getMine, slots, create, update, setAvailability, remove };
