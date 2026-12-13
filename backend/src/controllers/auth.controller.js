const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/User");
const { HttpError, asyncHandler, pick } = require("../utils/http");
const { validateRegistration, isValidPassword } = require("../utils/validators");

const sign = (user) => jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpires });

// Public registration always creates a PATIENT account
const register = asyncHandler(async (req, res) => {
  const errors = validateRegistration(req.body);
  if (errors.length) throw new HttpError(400, errors.join("; "));
  const { name, email, password, contactNumber } = req.body;
  if (await User.exists({ email: email.toLowerCase().trim() })) throw new HttpError(409, "Email already registered");
  const user = await User.create({ name, email, password, contactNumber, role: "patient" });
  res.status(201).json({ token: sign(user), user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") throw new HttpError(400, "email and password are required");
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(password))) throw new HttpError(401, "Invalid email or password");
  res.status(200).json({ token: sign(user), user });
});

const me = asyncHandler(async (req, res) => res.status(200).json({ user: req.user }));

const updateMe = asyncHandler(async (req, res) => {
  const data = pick(req.body, ["name", "contactNumber", "password"]);
  if (data.password !== undefined && !isValidPassword(data.password))
    throw new HttpError(400, "password must be at least 8 characters and contain a letter and a number");
  if (data.name !== undefined && String(data.name).trim().length < 2) throw new HttpError(400, "name is too short");
  Object.assign(req.user, data);
  await req.user.save();
  res.status(200).json({ user: req.user });
});

module.exports = { register, login, me, updateMe };
