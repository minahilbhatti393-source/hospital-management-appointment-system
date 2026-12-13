const { Router } = require("express");
const { protect, authorize } = require("../middleware/auth");
const { validateIdParam } = require("../utils/http");
const auth = require("../controllers/auth.controller");
const users = require("../controllers/users.controller");
const doctors = require("../controllers/doctors.controller");
const appointments = require("../controllers/appointments.controller");

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

// Auth
router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.get("/auth/me", protect, auth.me);
router.put("/auth/me", protect, auth.updateMe);

// Users (admin)
const usersRouter = Router();
usersRouter.param("id", validateIdParam);
usersRouter.use(protect, authorize("admin"));
usersRouter.route("/").get(users.list).post(users.create);
usersRouter.route("/:id").get(users.getOne).put(users.update).delete(users.remove);
router.use("/users", usersRouter);

// Doctors
const doctorsRouter = Router();
doctorsRouter.param("id", validateIdParam);
doctorsRouter.get("/", doctors.list); // public: anyone can browse doctors
doctorsRouter.post("/", protect, authorize("admin"), doctors.create);
doctorsRouter.get("/me", protect, authorize("doctor"), doctors.getMine);
doctorsRouter.get("/:id", doctors.getOne);
doctorsRouter.get("/:id/slots", doctors.slots);
doctorsRouter.put("/:id/availability", protect, authorize("admin", "doctor"), doctors.setAvailability);
doctorsRouter.put("/:id", protect, authorize("admin"), doctors.update);
doctorsRouter.delete("/:id", protect, authorize("admin"), doctors.remove);
router.use("/doctors", doctorsRouter);

// Appointments
const apptRouter = Router();
apptRouter.param("id", validateIdParam);
apptRouter.use(protect);
apptRouter.get("/", appointments.list);
apptRouter.post("/", authorize("patient"), appointments.create);
apptRouter.get("/:id", appointments.getOne);
apptRouter.put("/:id/cancel", appointments.cancel);
apptRouter.put("/:id/status", authorize("doctor", "admin"), appointments.updateStatus);
apptRouter.delete("/:id", authorize("admin"), appointments.remove);
router.use("/appointments", apptRouter);

module.exports = router;
