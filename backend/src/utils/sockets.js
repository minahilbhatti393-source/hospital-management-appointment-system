// Holds the Socket.IO instance so controllers can send real-time notifications
let io = null;

const setIO = (instance) => {
  io = instance;
};

const notifyUser = (userId, payload) => {
  if (io && userId) io.to(`user:${userId}`).emit("notification", payload);
};

const notifyRole = (role, payload) => {
  if (io) io.to(`role:${role}`).emit("notification", payload);
};

module.exports = { setIO, notifyUser, notifyRole };
