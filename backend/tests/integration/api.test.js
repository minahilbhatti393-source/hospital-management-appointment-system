process.env.JWT_SECRET = "test-secret";
const mongoose = require("mongoose");
const request = require("supertest");
const { io: ioClient } = require("socket.io-client");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { createHttpServer } = require("../../src/server");
const User = require("../../src/models/User");
const Doctor = require("../../src/models/Doctor");
const Appointment = require("../../src/models/Appointment");

let mongod, server, io, port, api;
let adminToken, patientToken, doctorToken, doctorId, appointmentId, date;

// A Monday at least a week in the future
function nextMonday() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 7);
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  ({ server, io } = createHttpServer());
  await new Promise((r) => server.listen(0, r));
  port = server.address().port;
  api = request(server);
  date = nextMonday();
  await User.create({ name: "Admin", email: "admin@test.com", password: "Admin123!", role: "admin" });
  const res = await api.post("/api/auth/login").send({ email: "admin@test.com", password: "Admin123!" });
  adminToken = res.body.token;
});

afterAll(async () => {
  io.close();
  await mongoose.disconnect();
  await mongod.stop();
});

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe("authentication", () => {
  test("registers a patient and hashes the password", async () => {
    const res = await api.post("/api/auth/register").send({ name: "Pat Ient", email: "pat@test.com", password: "Patient123" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("patient");
    expect(res.body.user.password).toBeUndefined();
    patientToken = res.body.token;
    const stored = await User.findOne({ email: "pat@test.com" }).select("+password");
    expect(stored.password).not.toBe("Patient123");
  });
  test("rejects invalid registration (400) and duplicate email (409)", async () => {
    expect((await api.post("/api/auth/register").send({ name: "x", email: "bad", password: "1" })).status).toBe(400);
    expect((await api.post("/api/auth/register").send({ name: "Pat Two", email: "pat@test.com", password: "Patient123" })).status).toBe(409);
  });
  test("login fails with wrong password (401)", async () => {
    expect((await api.post("/api/auth/login").send({ email: "pat@test.com", password: "wrong" })).status).toBe(401);
  });
  test("protected routes require a token (401) and the right role (403)", async () => {
    expect((await api.get("/api/appointments")).status).toBe(401);
    expect((await api.get("/api/users").set(auth(patientToken))).status).toBe(403);
    expect((await api.get("/api/users").set(auth(adminToken))).status).toBe(200);
  });
});

describe("doctors (admin CRUD)", () => {
  test("admin creates a doctor with a login account; patient cannot", async () => {
    const body = {
      name: "Dr. Test", specialization: "Cardiology", qualifications: "MBBS",
      availability: [{ day: "Monday", startTime: "09:00", endTime: "11:00" }],
      account: { email: "doc@test.com", password: "Doctor123" },
    };
    expect((await api.post("/api/doctors").set(auth(patientToken)).send(body)).status).toBe(403);
    const res = await api.post("/api/doctors").set(auth(adminToken)).send(body);
    expect(res.status).toBe(201);
    doctorId = res.body._id;
    const login = await api.post("/api/auth/login").send({ email: "doc@test.com", password: "Doctor123" });
    doctorToken = login.body.token;
  });
  test("lists doctors, filters by specialization and returns slots", async () => {
    expect((await api.get("/api/doctors?specialization=cardio")).body).toHaveLength(1);
    const res = await api.get(`/api/doctors/${doctorId}/slots?date=${date}`);
    expect(res.body.slots.map((s) => s.time)).toEqual(["09:00", "09:30", "10:00", "10:30"]);
  });
  test("invalid id returns 400, unknown id returns 404", async () => {
    expect((await api.get("/api/doctors/abc")).status).toBe(400);
    expect((await api.get("/api/doctors/000000000000000000000000")).status).toBe(404);
  });
});

describe("appointments", () => {
  test("patient books a slot, it is stored with references, and the doctor gets a WebSocket notification", async () => {
    const client = ioClient(`http://127.0.0.1:${port}`, { auth: { token: doctorToken } });
    await new Promise((resolve, reject) => {
      client.on("connect", resolve);
      client.on("connect_error", reject);
    });
    const received = new Promise((resolve) => client.on("notification", resolve));

    const res = await api.post("/api/appointments").set(auth(patientToken))
      .send({ doctorId, appointmentDate: date, appointmentTime: "09:00", reason: "Checkup" });
    expect(res.status).toBe(201);
    expect(res.body.patientId.name).toBe("Pat Ient"); // populated
    expect(res.body.status).toBe("booked");
    appointmentId = res.body._id;

    const stored = await Appointment.findById(appointmentId);
    expect(stored.appointmentTime).toBe("09:00");

    const note = await received;
    expect(note.type).toBe("appointment:new");
    client.close();
  });
  test("double booking the same slot returns 409", async () => {
    const res = await api.post("/api/appointments").set(auth(patientToken))
      .send({ doctorId, appointmentDate: date, appointmentTime: "09:00" });
    expect(res.status).toBe(409);
  });
  test("rejects unavailable times and past dates (400)", async () => {
    expect((await api.post("/api/appointments").set(auth(patientToken)).send({ doctorId, appointmentDate: date, appointmentTime: "15:00" })).status).toBe(400);
    expect((await api.post("/api/appointments").set(auth(patientToken)).send({ doctorId, appointmentDate: "2020-01-06", appointmentTime: "09:00" })).status).toBe(400);
  });
  test("doctor confirms; patient cannot change status", async () => {
    expect((await api.put(`/api/appointments/${appointmentId}/status`).set(auth(patientToken)).send({ status: "confirmed" })).status).toBe(403);
    const res = await api.put(`/api/appointments/${appointmentId}/status`).set(auth(doctorToken)).send({ status: "confirmed" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("confirmed");
  });
  test("patient cancels, slot is freed, second cancel is 409", async () => {
    expect((await api.put(`/api/appointments/${appointmentId}/cancel`).set(auth(patientToken))).status).toBe(200);
    expect((await api.put(`/api/appointments/${appointmentId}/cancel`).set(auth(patientToken))).status).toBe(409);
    const again = await api.post("/api/appointments").set(auth(patientToken))
      .send({ doctorId, appointmentDate: date, appointmentTime: "09:00" });
    expect(again.status).toBe(201);
  });
  test("users only see their own appointments", async () => {
    expect((await api.get("/api/appointments").set(auth(patientToken))).body.length).toBeGreaterThan(0);
    expect((await api.get("/api/appointments").set(auth(doctorToken))).body.length).toBeGreaterThan(0);
  });
  test("doctor with appointment history cannot be deleted (409)", async () => {
    expect((await api.delete(`/api/doctors/${doctorId}`).set(auth(adminToken))).status).toBe(409);
  });
});
