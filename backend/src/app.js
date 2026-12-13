const express = require("express");
const cors = require("cors");
const config = require("./config");
const routes = require("./routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());
app.use("/api", routes);
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);

module.exports = app;
