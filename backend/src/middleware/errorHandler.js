const { HttpError } = require("../utils/http");

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.name === "ValidationError")
    return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join("; ") });
  if (err.name === "CastError") return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ error: `Duplicate value for ${field}` });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" });
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
}

module.exports = errorHandler;
