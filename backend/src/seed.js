const User = require("./models/User");
const Doctor = require("./models/Doctor");

const weekdays = (startTime, endTime) =>
  ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => ({ day, startTime, endTime }));

// Inserts demo data only when the database has no users yet
async function seedIfEmpty() {
  if ((await User.countDocuments()) > 0) return;
  await User.create({ name: "Admin", email: "admin@hospital.com", password: "Admin123!", role: "admin" });
  await User.create({ name: "Demo Patient", email: "patient@hospital.com", password: "Patient123!", role: "patient", contactNumber: "0300-1234567" });

  const doctors = [
    { name: "Dr. Ayesha Khan", specialization: "Cardiology", qualifications: "MBBS, FCPS (Cardiology)", email: "ayesha@hospital.com", availability: weekdays("09:00", "13:00") },
    { name: "Dr. Bilal Ahmed", specialization: "Dermatology", qualifications: "MBBS, MD (Dermatology)", email: "bilal@hospital.com", availability: weekdays("14:00", "18:00") },
    { name: "Dr. Sana Malik", specialization: "Pediatrics", qualifications: "MBBS, DCH", email: "sana@hospital.com", availability: weekdays("10:00", "14:00") },
  ];
  for (const d of doctors) {
    const user = await User.create({ name: d.name, email: d.email, password: "Doctor123!", role: "doctor" });
    await Doctor.create({
      name: d.name, specialization: d.specialization, qualifications: d.qualifications,
      availability: d.availability, userId: user._id,
    });
  }
  console.log("Seeded demo data (admin@hospital.com / Admin123!)");
}

module.exports = { seedIfEmpty };
