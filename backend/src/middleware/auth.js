const jwt = require("jsonwebtoken");
const config = require("../config");
const User = require("../models/User");
const { HttpError, asyncHandler } = require("../utils/http");

// Verifies the JWT and attaches the user to req.user
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Authentication required");
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, "User no longer exists");
  req.user = user;
  next();
});

// Role-based authorization
const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, "You do not have permission to do this"));

module.exports = { protect, authorize };
