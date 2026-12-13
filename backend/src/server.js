const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const app = require("./app");
const config = require("./config");
const User = require("./models/User");
const { setIO } = require("./utils/sockets");

// Creates the HTTP server with Socket.IO attached (not listening yet)
function createHttpServer() {
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: config.clientOrigin } });

  // Authenticate every socket connection with the same JWT used for the REST API
  io.use(async (socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth && socket.handshake.auth.token, config.jwtSecret);
      const user = await User.findById(payload.id);
      if (!user) return next(new Error("Unauthorized"));
      socket.user = user;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user._id}`);
    socket.join(`role:${socket.user.role}`);
  });

  setIO(io);
  return { server, io };
}

module.exports = { createHttpServer };
