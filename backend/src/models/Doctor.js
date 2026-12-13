const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    },
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "name is required"], trim: true },
    specialization: { type: String, required: [true, "specialization is required"], trim: true },
    qualifications: { type: String, required: [true, "qualifications are required"], trim: true },
    availability: { type: [availabilitySchema], default: [] },
    contactNumber: { type: String, trim: true, default: "" },
    // Optional link to the doctor's login account
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);
