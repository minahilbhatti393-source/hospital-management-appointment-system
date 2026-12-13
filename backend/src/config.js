require("dotenv").config();

module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/hospital_system",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  jwtExpires: "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
};
