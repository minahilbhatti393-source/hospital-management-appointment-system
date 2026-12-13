const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const { HttpError, asyncHandler, pick } = require("../utils/http");
const { validateRegistration, isValidPassword } = require("../utils/validators");

const ROLES = ["patient", "doctor", "admin"];

const list = asyncHandler(async (req, res) => {
  const filter = ROLES.includes(req.query.role) ? { role: req.query.role } : {};
  res.status(200).json(await User.find(filter).sort({ createdAt: -1 }));
});

const getOne = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, "User not found");
  res.status(200).json(user);
});

const create = asyncHandler(async (req, res) => {
  const errors = validateRegistration(req.body);
  if (req.body && req.body.role !== undefined && !ROLES.includes(req.body.role)) errors.push("role is invalid");
  if (errors.length) throw new HttpError(400, errors.join("; "));
  const { name, email, password, contactNumber, role } = req.body;
  if (await User.exists({ email: email.toLowerCase().trim() })) throw new HttpError(409, "Email already registered");
  res.status(201).json(await User.create({ name, email, password, contactNumber, role: role || "patient" }));
});

const update = asyncHandler(async (req, res) => {
  const data = pick(req.body, ["name", "contactNumber", "role", "password"]);
  if (data.role !== undefined && !ROLES.includes(data.role)) throw new HttpError(400, "role is invalid");
  if (data.password !== undefined && !isValidPassword(data.password))
    throw new HttpError(400, "password must be at least 8 characters and contain a letter and a number");
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, "User not found");
  if (data.role && data.role !== user.role && user._id.equals(req.user._id))
    throw new HttpError(409, "You cannot change your own role");
  Object.assign(user, data);
  await user.save();
  res.status(200).json(user);
});

// Restrict: users with appointments or a doctor profile cannot be deleted
const remove = asyncHandler(async (req, res) => {
  if (req.user._id.equals(req.params.id)) throw new HttpError(409, "You cannot delete your own account");
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, "User not found");
  if ((await Appointment.exists({ patientId: user._id })) || (await Doctor.exists({ userId: user._id })))
    throw new HttpError(409, "User is linked to appointments or a doctor profile and cannot be deleted");
  await user.deleteOne();
  res.sendStatus(204);
});

module.exports = { list, getOne, create, update, remove };
