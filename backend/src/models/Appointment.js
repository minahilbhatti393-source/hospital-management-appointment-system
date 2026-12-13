const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    appointmentDate: { type: Date, required: true }, // stored as UTC midnight of the chosen day
    appointmentTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    status: { type: String, enum: ["booked", "confirmed", "completed", "cancelled"], default: "booked" },
    reason: { type: String, trim: true, default: "" },
    // doctor+date+time for ACTIVE appointments only. The sparse unique index prevents
    // double booking; the key is removed when an appointment is cancelled.
    slotKey: { type: String },
  },
  { timestamps: true }
);

appointmentSchema.index({ slotKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Appointment", appointmentSchema);
