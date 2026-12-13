const mongoose = require("mongoose");
const config = require("./config");
const { createHttpServer } = require("./server");
const { seedIfEmpty } = require("./seed");
const User = require("./models/User");
const Doctor = require("./models/Doctor");
const Appointment = require("./models/Appointment");

// Retry so the API still starts if MongoDB is slow to become ready
async function connectWithRetry(attempts = 20, delayMs = 3000) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 3000 });
      console.log("Connected to MongoDB");
      return;
    } catch (err) {
      console.log(`MongoDB connection failed (${i}/${attempts}): ${err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error("Could not connect to MongoDB");
}

(async () => {
  await connectWithRetry();
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]); // build indexes
  if (process.env.SEED !== "false") await seedIfEmpty();
  const { server } = createHttpServer();
  server.listen(config.port, "0.0.0.0", () => console.log(`API + Socket.IO listening on ${config.port}`));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
